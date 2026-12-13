import type { INodeProperties } from 'n8n-workflow';
import { accountIdFilter } from '../../shared/descriptions';

const showForCostGet = { resource: ['cost'], operation: ['get'] };

/** The API wants calendar days (YYYY-MM-DD); the picker gives a date-time. */
const toDay = '={{ String($value).slice(0, 10) }}';

export const costDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['cost'] } },
		options: [
			{
				name: 'Get',
				value: 'get',
				action: 'Get daily costs',
				description: 'Get daily AWS spend in US dollars, optionally split by service or account',
				routing: {
					request: { method: 'GET', url: '/costs' },
				},
			},
		],
		default: 'get',
	},
	{
		displayName: 'Group By',
		name: 'groupBy',
		type: 'options',
		displayOptions: { show: showForCostGet },
		options: [
			{ name: 'Day', value: 'none', description: 'One row per day' },
			{ name: 'Day and Service', value: 'service', description: 'One row per day and AWS service' },
			{ name: 'Day and Account', value: 'account', description: 'One row per day and AWS account' },
		],
		default: 'none',
		routing: { send: { type: 'query', property: 'group_by' } },
	},
	{
		displayName: 'Output',
		name: 'output',
		type: 'options',
		displayOptions: { show: showForCostGet },
		options: [
			{
				name: 'One Item per Row',
				value: 'rows',
				description: 'Each day (or day and service/account) becomes its own item',
			},
			{
				name: 'Summary',
				value: 'summary',
				description: 'A single item with the rows plus totals and the date range',
			},
		],
		default: 'rows',
		routing: {
			output: {
				postReceive: [
					{
						type: 'rootProperty',
						enabled: '={{ $value === "rows" }}',
						properties: { property: 'data' },
					},
				],
			},
		},
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		displayOptions: { show: showForCostGet },
		default: {},
		options: [
			accountIdFilter,
			{
				displayName: 'From',
				name: 'from',
				type: 'dateTime',
				default: '',
				description:
					'First day to include (UTC). Defaults to 29 days before "To". Your plan limits how far back you can go.',
				routing: { send: { type: 'query', property: 'from', value: toDay } },
			},
			{
				displayName: 'To',
				name: 'to',
				type: 'dateTime',
				default: '',
				description: 'Last day to include (UTC), not in the future. Defaults to today.',
				routing: { send: { type: 'query', property: 'to', value: toDay } },
			},
		],
	},
];
