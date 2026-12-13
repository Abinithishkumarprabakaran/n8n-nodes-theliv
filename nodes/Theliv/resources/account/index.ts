import type { INodeProperties } from 'n8n-workflow';

const showForAccounts = { resource: ['account'] };

export const accountDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: showForAccounts },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many accounts',
				description: 'List your connected AWS accounts with month-to-date spend',
				routing: {
					request: { method: 'GET', url: '/accounts' },
					output: {
						postReceive: [{ type: 'rootProperty', properties: { property: 'data' } }],
					},
				},
			},
		],
		default: 'getAll',
	},
	{
		displayName: 'Include Disconnected',
		name: 'includeDisconnected',
		type: 'boolean',
		displayOptions: { show: { ...showForAccounts, operation: ['getAll'] } },
		default: false,
		description: 'Whether to also return accounts that are no longer connected',
		routing: {
			send: { type: 'query', property: 'include_disconnected', value: '={{ String($value) }}' },
		},
	},
];
