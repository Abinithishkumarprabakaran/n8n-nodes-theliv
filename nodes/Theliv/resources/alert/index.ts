import type { INodeProperties } from 'n8n-workflow';
import {
	accountIdFilter,
	listRequest,
	paginationFields,
	sinceFilter,
} from '../../shared/descriptions';

export const alertDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['alert'] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many alerts',
				description: 'List cost-spike alerts, newest first, with the AI explanation when there is one',
				routing: listRequest('/alerts'),
			},
		],
		default: 'getAll',
	},
	...paginationFields('alert'),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		displayOptions: { show: { resource: ['alert'], operation: ['getAll'] } },
		default: {},
		options: [
			accountIdFilter,
			{
				displayName: 'Service',
				name: 'service',
				type: 'string',
				default: '',
				placeholder: 'Amazon EC2',
				description: 'Exact AWS service name, as Theliv shows it',
				routing: { send: { type: 'query', property: 'service' } },
			},
			sinceFilter('creation time'),
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'All', value: 'all' },
					{ name: 'Open', value: 'open' },
					{ name: 'Resolved', value: 'resolved' },
				],
				default: 'open',
				routing: { send: { type: 'query', property: 'status' } },
			},
		],
	},
];
