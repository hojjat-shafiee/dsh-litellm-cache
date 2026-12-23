# Contributing

Thanks for helping improve the DSH + LiteLLM local response-cache integration.

## Start with an issue

Please [search existing issues](https://github.com/hojjat-shafiee/dsh-litellm-cache/issues) and open an issue before substantial work. Describe the problem, DSH/LiteLLM versions, provider protocol, and sanitized steps to reproduce. Never post keys, private prompts, cached content, account details, or sensitive logs. For a security vulnerability, do not open a public issue; contact the maintainer privately through GitHub.

Wait for discussion/maintainer feedback before starting a large change. Small documentation fixes can go directly to a PR, but linking an issue is still preferred.

## Pull request process

1. Fork the repository and create a focused branch from `main`.
2. Keep changes narrow; do not include unrelated formatting or generated files.
3. Add or update tests/documentation and verify the sample config, package metadata, and DSH bundle structure.
4. Review your diff and remove secrets, personal data, local paths, cache contents, and machine-specific files.
5. Open a pull request against `main`, summarize the reason and behavior, list checks run and not run, and link the issue. Use `Fixes #<issue-number>` when the PR closes an issue.
6. Address review feedback with follow-up commits and keep the PR focused.

## Local checks

This repository currently provides configuration/docs rather than a runtime implementation or test suite. At minimum, validate JSON and YAML syntax, ensure every declared package file exists, and inspect the complete diff. Do not claim that a cache hit works unless you exercised an actual LiteLLM proxy and DSH request.

## Contributor conduct

Be respectful, specific, and constructive. Report disagreements as technical trade-offs. Do not submit code or documentation that exposes secrets or suggests exposing the local proxy without authentication and network controls.
