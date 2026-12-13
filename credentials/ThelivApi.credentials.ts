import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	Icon,
	INodeProperties,
} from 'n8n-workflow';

export class ThelivApi implements ICredentialType {
	name = 'thelivApi';

	displayName = 'Theliv API';

	icon: Icon = { light: 'file:theliv.svg', dark: 'file:theliv.dark.svg' };

	documentationUrl = 'https://github.com/Abinithishkumarprabakaran/n8n-nodes-theliv#credentials';

	properties: INodeProperties[] = [
		{
			displayName: 'Theliv URL',
			name: 'url',
			type: 'string',
			required: true,
			default: '',
			placeholder: 'https://theliv.example.com',
			description: 'The address you open Theliv at, without /api/v1',
		},
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			placeholder: 'cg_live_...',
			description: 'Create one in Theliv under Settings → Security → API keys (Pro plan)',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.url.replace(/\\/+$/, "")}}/api/v1',
			url: '/me',
			method: 'GET',
		},
	};
}
