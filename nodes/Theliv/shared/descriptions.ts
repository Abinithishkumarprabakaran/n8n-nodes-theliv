import type { IDataObject, INodeProperties } from 'n8n-workflow';

/** The API caps a page at 100 items. */
export const MAX_PAGE_SIZE = 100;

/**
 * An account picker filled from GET /accounts. Used inside a "Filters"
 * collection, so it is only sent when the user adds it.
 */
export const accountIdFilter: INodeProperties = {
	displayName: 'Account Name or ID',
	name: 'accountId',
	type: 'options',
	default: '',
	description:
		'Only include this AWS account. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
	typeOptions: {
		loadOptions: {
			routing: {
				request: {
					method: 'GET',
					url: '/accounts',
					qs: { include_disconnected: 'true' },
				},
				output: {
					postReceive: [
						{ type: 'rootProperty', properties: { property: 'data' } },
						{
							type: 'setKeyValue',
							properties: {
								name: '={{ $responseItem.name + " (" + $responseItem.aws_account_id + ")" }}',
								value: '={{ $responseItem.id }}',
							},
						},
						{ type: 'sort', properties: { key: 'name' } },
					],
				},
			},
		},
	},
	routing: {
		send: { type: 'query', property: 'account_id' },
	},
};

/**
 * "Since" filter for the paginated lists. The API takes any ISO-8601
 * date-time; n8n's picker gives a local time without an offset, so it is
 * normalised to UTC here.
 */
export function sinceFilter(field: string): INodeProperties {
	return {
		displayName: 'Since',
		name: 'since',
		type: 'dateTime',
		default: '',
		description: `Only include items whose ${field} is at or after this time`,
		routing: {
			send: {
				type: 'query',
				property: 'since',
				value: '={{ new Date($value).toISOString() }}',
			},
		},
	};
}

/**
 * "Return All" and "Limit" for the cursor-paginated lists (/alerts,
 * /findings). The page size itself is sent by the operation's request
 * (see listRequest) so the first page is already a full one.
 */
export function paginationFields(resource: string): INodeProperties[] {
	const show = { resource: [resource], operation: ['getAll'] };
	return [
		{
			displayName: 'Return All',
			name: 'returnAll',
			type: 'boolean',
			displayOptions: { show },
			default: false,
			description: 'Whether to return all results or only up to a given limit',
			routing: {
				send: { paginate: '={{ $value }}' },
				operations: {
					pagination: {
						type: 'generic',
						properties: {
							continue: '={{ $response.body.pagination.has_more === true }}',
							// n8n spreads this over the request shallowly, so `qs` must
							// carry the original query (filters, limit) plus the cursor.
							// $response is empty before the first page.
							request: {
								// An expression that resolves to the whole query object;
								// the type only allows a literal object, hence the cast.
								qs: '={{ $response.body ? Object.assign({}, $request.qs, { cursor: $response.body.pagination.next_cursor }) : $request.qs }}' as unknown as IDataObject,
							},
						},
					},
				},
			},
		},
		{
			displayName: 'Limit',
			name: 'limit',
			type: 'number',
			displayOptions: { show: { ...show, returnAll: [false] } },
			typeOptions: { minValue: 1, maxValue: MAX_PAGE_SIZE },
			default: 50,
			description: 'Max number of results to return',
			routing: {
				output: { maxResults: '={{ $value }}' },
			},
		},
	];
}

/** Request for a cursor-paginated list: full pages when returning all. */
export function listRequest(url: string) {
	return {
		request: {
			method: 'GET' as const,
			url,
			qs: {
				limit: `={{ $parameter.returnAll ? ${MAX_PAGE_SIZE} : $parameter.limit }}`,
			},
		},
		output: {
			postReceive: [{ type: 'rootProperty' as const, properties: { property: 'data' } }],
		},
	};
}
