import type { INodeProperties } from 'n8n-workflow';
import {
	accountIdFilter,
	listRequest,
	paginationFields,
	sinceFilter,
} from '../../shared/descriptions';

export const FINDING_CATEGORIES = [
	{ name: 'GP2 to GP3 Volume', value: 'gp2_to_gp3' },
	{ name: 'Idle EC2 Instance', value: 'idle_ec2' },
	{ name: 'Orphaned Elastic IP', value: 'orphaned_eip' },
	{ name: 'Unattached EBS Volume', value: 'unattached_ebs' },
];

export const findingDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['finding'] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many findings',
				description: 'List waste findings from the Waste Scanner, newest detection first',
				routing: listRequest('/findings'),
			},
		],
		default: 'getAll',
	},
	...paginationFields('finding'),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		displayOptions: { show: { resource: ['finding'], operation: ['getAll'] } },
		default: {},
		options: [
			accountIdFilter,
			{
				displayName: 'Category',
				name: 'category',
				type: 'options',
				options: FINDING_CATEGORIES,
				default: 'unattached_ebs',
				routing: { send: { type: 'query', property: 'category' } },
			},
			sinceFilter('detection time'),
			{
				displayName: 'State',
				name: 'state',
				type: 'options',
				options: [
					{ name: 'Acknowledged', value: 'acknowledged' },
					{ name: 'Attested', value: 'attested' },
					{ name: 'Detected', value: 'detected' },
					{ name: 'Dismissed', value: 'dismissed' },
					{ name: 'Resolved', value: 'resolved' },
				],
				default: 'detected',
				routing: { send: { type: 'query', property: 'state' } },
			},
		],
	},
];
