import { NodeConnectionTypes, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { accountDescription } from './resources/account';
import { alertDescription } from './resources/alert';
import { costDescription } from './resources/cost';
import { findingDescription } from './resources/finding';

export class Theliv implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Theliv',
		name: 'theliv',
		icon: { light: 'file:theliv.svg', dark: 'file:theliv.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Read AWS spend, cost-spike alerts and waste findings from Theliv',
		defaults: {
			name: 'Theliv',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'thelivApi',
				required: true,
			},
		],
		requestDefaults: {
			baseURL: '={{$credentials.url.replace(/\\/+$/, "")}}/api/v1',
			headers: {
				Accept: 'application/json',
			},
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Account', value: 'account' },
					{ name: 'Alert', value: 'alert' },
					{ name: 'Cost', value: 'cost' },
					{ name: 'Finding', value: 'finding' },
				],
				default: 'alert',
			},
			...accountDescription,
			...alertDescription,
			...costDescription,
			...findingDescription,
		],
	};
}
