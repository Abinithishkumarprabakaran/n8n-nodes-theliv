# Changelog

## 0.1.1

- Releases are now staged on npm by GitHub Actions through trusted publishing (OIDC), with provenance, and approved by hand. No npm token is stored anywhere.
- The package no longer ships the TypeScript build cache (`dist/tsconfig.tsbuildinfo`).
- No changes to the nodes.

## 0.1.0

- Theliv node: Account (Get Many), Alert (Get Many), Cost (Get), Finding (Get Many), with cursor pagination and an account picker.
- Theliv Trigger: polls for new alerts or new findings, de-duplicated by id.
- Theliv API credential (URL + API key), tested with `GET /api/v1/me`.
