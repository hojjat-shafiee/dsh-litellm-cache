# Agent guidance

## Project scope

This repository is a DSH bundle plus an example LiteLLM Proxy configuration. Keep it small, safe, and compatible with DSH's documented plugin and provider seams. Do not monkey-patch network APIs, change unrelated provider routes, or claim DSH-wide response caching.

## Before making changes

1. Read `README.md`, the relevant configuration, and the issue linked by the change.
2. For DSH API assumptions, use the installed-version documentation and public supported extension APIs. Do not infer contracts from an unrelated DSH checkout.
3. For LiteLLM configuration assumptions, check current official LiteLLM documentation and identify version-dependent behavior.
4. If the request is ambiguous, ask in the issue before implementing behavior-changing work.

## Safety and privacy

- Never add real API keys, proxy secrets, user prompts, cached responses, personal data, or private URLs to source, examples, logs, tests, issues, or commits.
- Keep the sample proxy bound to localhost unless an issue explicitly requests a secure deployment design and the maintainer approves it.
- Do not install packages, execute downloaded code, publish releases, or change a user's DSH profile without explicit authorization.
- Exact-match response caching can replay a prior answer, including a tool-call decision. Preserve the warning and require specific tests before changing cache behavior.

## Changes and verification

- Keep the LiteLLM model alias in `litellm-config.yaml` synchronized with the provider model ID in `cordis.patch.yml`.
- Keep package metadata, DSH engine range, locale metadata, license, and documentation consistent.
- Validate JSON, YAML syntax where tooling is available, SVG XML, and all files referenced by `package.json`.
- Do not report integration as tested unless a real local LiteLLM proxy and DSH route were exercised. State untested upstreams and environmental constraints.
- Add or update documentation and tests for every behavior change. Keep pull requests focused and link the motivating issue.

## Review expectations

Before proposing a PR, inspect the complete diff, verify no credentials or generated cache data are present, run the available checks, and summarize behavior, test results, risks, and remaining limitations.
