import {
	NodeApiError,
	NodeConnectionTypes,
	type IDataObject,
	type ILoadOptionsFunctions,
	type INodeExecutionData,
	type INodePropertyOptions,
	type INodeType,
	type INodeTypeDescription,
	type IPollFunctions,
	type JsonObject,
} from 'n8n-workflow';
import { FINDING_CATEGORIES } from './resources/finding';
import { MAX_PAGE_SIZE } from './shared/descriptions';

type EventName = 'newAlert' | 'newFinding';

interface EventConfig {
	path: string;
	/** The timestamp `since` filters on, and the one the watermark tracks. */
	timeField: 'created_at' | 'detected_at';
}

const EVENTS: Record<EventName, EventConfig> = {
	newAlert: { path: '/alerts', timeField: 'created_at' },
	newFinding: { path: '/findings', timeField: 'detected_at' },
};

/**
 * Pages fetched in one poll at most. At 100 items a page that is 1,000 new
 * items, far above what Theliv's nightly jobs write, and it keeps one poll
 * well inside the API's 20 requests / 10 s per-key limit.
 */
const MAX_PAGES_PER_POLL = 10;

interface PollState {
	event?: EventName;
	/** Newest timestamp already seen; the next poll asks for `since` this. */
	watermark?: string;
	/** Ids seen at exactly the watermark: `since` is inclusive. */
	seenIds?: string[];
}

interface ListResponse {
	data: IDataObject[];
	pagination: { has_more: boolean; next_cursor: string | null };
}

type RequestContext = IPollFunctions | ILoadOptionsFunctions;

async function thelivGet(
	this: RequestContext,
	path: string,
	qs: IDataObject = {},
): Promise<unknown> {
	const credentials = await this.getCredentials('thelivApi');
	const baseUrl = String(credentials.url).replace(/\/+$/, '');
	try {
		return (await this.helpers.httpRequestWithAuthentication.call(this, 'thelivApi', {
			method: 'GET',
			url: `${baseUrl}/api/v1${path}`,
			qs,
			json: true,
		})) as unknown;
	} catch (error) {
		throw new NodeApiError(this.getNode(), error as JsonObject);
	}
}

/** Every item matching `qs`, newest first, up to MAX_PAGES_PER_POLL pages. */
async function listAll(this: IPollFunctions, path: string, qs: IDataObject): Promise<IDataObject[]> {
	const items: IDataObject[] = [];
	let cursor: string | null = null;
	for (let page = 0; page < MAX_PAGES_PER_POLL; page++) {
		const response = (await thelivGet.call(this, path, {
			...qs,
			limit: MAX_PAGE_SIZE,
			...(cursor ? { cursor } : {}),
		})) as ListResponse;
		items.push(...response.data);
		if (!response.pagination.has_more || !response.pagination.next_cursor) break;
		cursor = response.pagination.next_cursor;
	}
	return items;
}

function timeOf(item: IDataObject, field: string): number {
	return Date.parse(String(item[field]));
}

export class ThelivTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Theliv Trigger',
		name: 'thelivTrigger',
		icon: { light: 'file:theliv.svg', dark: 'file:theliv.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["event"]}}',
		description: 'Starts the workflow when Theliv raises a cost-spike alert or a waste finding',
		defaults: {
			name: 'Theliv Trigger',
		},
		polling: true,
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'thelivApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Event',
				name: 'event',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'New Alert',
						value: 'newAlert',
						description: 'A cost spike was detected',
					},
					{
						name: 'New Finding',
						value: 'newFinding',
						description: 'The Waste Scanner found something to clean up',
					},
				],
				default: 'newAlert',
			},
			{
				displayName: 'Filters',
				name: 'filters',
				type: 'collection',
				placeholder: 'Add Filter',
				default: {},
				options: [
					{
						displayName: 'Account Name or ID',
						name: 'accountId',
						type: 'options',
						typeOptions: { loadOptionsMethod: 'getAccounts' },
						default: '',
						description:
							'Only trigger for this AWS account. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
					},
					{
						displayName: 'Alert Status',
						name: 'status',
						type: 'options',
						displayOptions: { show: { '/event': ['newAlert'] } },
						options: [
							{ name: 'All', value: 'all' },
							{ name: 'Open', value: 'open' },
							{ name: 'Resolved', value: 'resolved' },
						],
						default: 'open',
						description: 'Only trigger for alerts in this status when they are first seen',
					},
					{
						displayName: 'Category',
						name: 'category',
						type: 'options',
						displayOptions: { show: { '/event': ['newFinding'] } },
						options: FINDING_CATEGORIES,
						default: 'unattached_ebs',
						description: 'Only trigger for findings of this kind',
					},
					{
						displayName: 'Service',
						name: 'service',
						type: 'string',
						displayOptions: { show: { '/event': ['newAlert'] } },
						default: '',
						placeholder: 'Amazon EC2',
						description: 'Only trigger for alerts on this exact AWS service name',
					},
				],
			},
		],
	};

	methods = {
		loadOptions: {
			async getAccounts(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const response = (await thelivGet.call(this, '/accounts', {
					include_disconnected: 'true',
				})) as { data: IDataObject[] };
				return response.data
					.map((account) => ({
						name: `${String(account.name)} (${String(account.aws_account_id)})`,
						value: String(account.id),
					}))
					.sort((a, b) => a.name.localeCompare(b.name));
			},
		},
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const event = this.getNodeParameter('event') as EventName;
		const filters = this.getNodeParameter('filters', {}) as IDataObject;
		const { path, timeField } = EVENTS[event];

		const qs: IDataObject = {};
		if (filters.accountId) qs.account_id = filters.accountId;
		if (event === 'newAlert') {
			if (filters.status) qs.status = filters.status;
			if (filters.service) qs.service = filters.service;
		} else if (filters.category) {
			qs.category = filters.category;
		}

		// A manual "Fetch Test Event" shows the newest item and leaves the
		// polling state alone.
		if (this.getMode() === 'manual') {
			const latest = (await thelivGet.call(this, path, { ...qs, limit: 1 })) as ListResponse;
			return latest.data.length ? [this.helpers.returnJsonArray(latest.data)] : null;
		}

		const state = this.getWorkflowStaticData('node') as PollState;
		if (state.event !== event) {
			// First poll, or the event was switched: start from what exists now.
			state.event = event;
			state.watermark = undefined;
			state.seenIds = [];
		}

		if (!state.watermark) {
			const latest = (await thelivGet.call(this, path, { ...qs, limit: 1 })) as ListResponse;
			const newest = latest.data[0];
			if (newest) {
				// Several items can share the newest timestamp: mark them all seen.
				const sameTime = await listAll.call(this, path, { ...qs, since: newest[timeField] });
				state.watermark = String(newest[timeField]);
				state.seenIds = sameTime.map((item) => String(item.id));
			} else {
				state.watermark = new Date().toISOString();
				state.seenIds = [];
			}
			return null;
		}

		const items = await listAll.call(this, path, { ...qs, since: state.watermark });
		const seen = new Set(state.seenIds ?? []);
		const fresh = items.filter((item) => !seen.has(String(item.id)));

		let watermark = state.watermark;
		for (const item of items) {
			if (timeOf(item, timeField) > Date.parse(watermark)) watermark = String(item[timeField]);
		}
		const atWatermark = items
			.filter((item) => timeOf(item, timeField) === Date.parse(watermark))
			.map((item) => String(item.id));
		state.seenIds =
			watermark === state.watermark ? [...new Set([...seen, ...atWatermark])] : atWatermark;
		state.watermark = watermark;

		if (!fresh.length) return null;
		// The API lists newest first; emit in the order things happened.
		return [this.helpers.returnJsonArray(fresh.reverse())];
	}
}
