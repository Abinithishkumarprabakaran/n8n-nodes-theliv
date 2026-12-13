# n8n-nodes-theliv

This is an n8n community node. It lets you use [Theliv](https://github.com/Abinithishkumarprabakaran/n8n-nodes-theliv#about-theliv) in your n8n workflows.

Theliv watches AWS accounts for cost spikes and waste. It explains each spike, estimates what fixing it would save, and only counts savings once a later scan proves them. This package reads that data through Theliv's read-only public API, so you can route spikes to Slack or Teams, open tickets for waste findings, or feed daily spend into a report.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/n8n-community-license/) workflow automation platform.

[Installation](#installation)
[Operations](#operations)
[Credentials](#credentials)
[Compatibility](#compatibility)
[Usage](#usage)
[Resources](#resources)
[Version history](#version-history)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation and install `n8n-nodes-theliv`.

## Operations

The package has two nodes.

### Theliv

| Resource | Operation | What it returns |
|---|---|---|
| Account | Get Many | Your connected AWS accounts with month-to-date spend. Optionally includes disconnected accounts. |
| Alert | Get Many | Cost-spike alerts, newest first: the day's cost, the 7-day baseline, the change, and the AI explanation when there is one. Filter by status, account, service, or creation time. |
| Cost | Get | Daily AWS spend in US dollars for a date range, by day, by day and service, or by day and account. Returns one item per row, or one summary item with totals. |
| Finding | Get Many | Waste Scanner findings (unattached EBS volumes, orphaned Elastic IPs, gp2 volumes that should be gp3, idle EC2 instances), newest first, with estimated monthly savings. Filter by state, category, account, or detection time. |

Alert and Finding support **Return All**, which follows the API's cursor pagination for you. The node can also be used as a tool by an AI Agent.

### Theliv Trigger

A polling trigger that starts a workflow on:

- **New Alert**: Theliv detected a cost spike. Filter by account, service, or status.
- **New Finding**: the Waste Scanner found something to clean up. Filter by account or category.

Each item is emitted once. The first poll after you activate the workflow only records where to start, so existing alerts don't flood the workflow. "Fetch Test Event" returns the newest item without changing that position.

## Credentials

You need a Theliv account on the **Pro** plan (or a Pro trial). API keys are personal: a key sees the same accounts its creator sees.

1. In Theliv, open **Settings → Security → API keys** and create a key. Copy it when it is shown, because it is shown only once. It starts with `cg_live_`.
2. In n8n, create a **Theliv API** credential:
   - **Theliv URL**: the address you open Theliv at, for example `https://theliv.example.com`. Leave off `/api/v1`.
   - **API Key**: the key from step 1.
3. Save. n8n tests the credential by calling `GET /api/v1/me`.

A key stops working when it is revoked, when it expires, when its creator leaves the organization, or when the plan no longer includes API access. The error message says which.

## Compatibility

Built with `@n8n/node-cli` 1.5.5 and tested against n8n 2.50.9. Older versions haven't been tested.

## Usage

- **Rate limit:** each key can make 20 requests per 10 seconds. Return All fetches 100 items per request, and the trigger reads at most 10 pages per poll, so normal use stays well inside the limit.
- **Dates:** costs are per UTC day. The Cost node's From and To take the calendar day you pick. Pro plans can look back 90 days.
- **Estimates vs. proof:** `estimated_monthly_savings_usd` on a finding is an estimate. Theliv credits verified savings only after a later scan proves the change, and the API doesn't expose that ledger yet.
- **Example workflow:** Theliv Trigger (New Alert, status Open) → AI Agent writes a two-line summary from `ai.explanation` and `delta_usd` → Slack message to your FinOps channel.

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [Theliv API reference](#about-theliv): the endpoints this package uses are `/me`, `/accounts`, `/costs`, `/alerts` and `/findings` under `/api/v1`, with Bearer key authentication.

## About Theliv

Theliv is an AWS cost-monitoring product built by Abinithish Kumar Prabakaran. Its public API is read-only in v1: nothing in this package can change your AWS accounts or your Theliv data.

## Version history

### 0.1.1

Release pipeline moved to npm trusted publishing with staged releases; smaller package. No node changes.

### 0.1.0

First release: Theliv node (Account, Alert, Cost, Finding) and Theliv Trigger (New Alert, New Finding).
