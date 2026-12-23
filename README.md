# LiteLLM local response cache for DeepSeek Harness

An installable local DSH bundle that adds a separate `local-cache` provider route pointing to a LiteLLM proxy on `127.0.0.1:4000`. LiteLLM can return a cached response for an exact matching request; cache misses continue to your configured upstream model.

> **Status:** This is an integration example, not an official DSH or LiteLLM product. LiteLLM must be installed and started separately. The example has not been tested against every upstream provider or with every DSH workflow.

## What is cached?

This project configures LiteLLM's **exact-match response cache**, not provider-side prompt/KV caching. No embedding model or other model is needed for exact-match caching. The first matching request is sent upstream; subsequent identical requests may be served from cache. Changes to the request body typically result in a miss.

The supplied example uses LiteLLM's `local` in-memory backend:

- Cache data is cleared when the LiteLLM process restarts.
- The cache is not shared between worker processes or replicas.
- Treat cached prompts and responses as sensitive data.
- Before relying on caching for tool/agent workflows, test streaming and cached tool-call behavior with your LiteLLM version and provider. A cached response can replay a previous model decision.

For shared multi-worker caching, consult LiteLLM's [Redis and Valkey documentation](https://docs.litellm.ai/docs/proxy/caching_redis). This project does not configure Redis by default.

## Architecture

```text
DeepSeek Harness -- compatible API --> LiteLLM local proxy -- cache miss --> upstream model API
                                               |-- exact cache hit --> cached response
```

The bundle uses DSH's supported `@deepseek-ai/dsh-llm-pi-ai/provider` route. It adds `local-cache` without changing or intercepting other provider routes. Select the new route in DSH when you want to use it.

## Prerequisites

- A DSH installation compatible with this bundle (`0.3.0-rc.5` or later in the `0.3.x` range).
- Python and LiteLLM Proxy installed according to [LiteLLM's official quick start](https://docs.litellm.ai/docs/proxy/quick_start).
- An upstream provider/model that LiteLLM supports. The supplied sample uses a compatible upstream; adapt it for another provider using its LiteLLM provider documentation.

This project does **not** install software, start LiteLLM, or change DSH's active model automatically.

## Setup

### 1. Configure LiteLLM

Copy [`litellm-config.yaml`](litellm-config.yaml) to a private location. Replace `REPLACE_WITH_UPSTREAM_MODEL` with the model identifier accepted by your upstream provider. If needed, update `UPSTREAM_BASE_URL` and the provider/model prefix to match your service.

Set these variables in the environment used to launch LiteLLM:

- `UPSTREAM_BASE_URL`: upstream API base URL.
- `UPSTREAM_API_KEY`: upstream provider API key.
- `LITELLM_MASTER_KEY`: a new, private key that clients must use to authenticate to the local proxy.

Do not commit secrets or put them in this repository. For a local PowerShell test, set the values in a private terminal session, then start LiteLLM:

```powershell
$env:UPSTREAM_BASE_URL = 'https://api.example.com/v1'
$env:UPSTREAM_API_KEY = 'YOUR_UPSTREAM_KEY'
$env:LITELLM_MASTER_KEY = 'YOUR_PRIVATE_PROXY_KEY'
litellm --config 'C:\path\to\litellm-config.yaml' --host 127.0.0.1
```

Replace all example values. Bind to `127.0.0.1`; do not expose this local proxy to an untrusted network. Keep this process running while DSH uses the route.

### 2. Add the LiteLLM key to DSH

The DSH route refers to a credential named `LITELLM_MASTER_KEY`. Add the **same** proxy key to DSH's credential settings for this reference. Do not put the key in `cordis.patch.yml` or commit it.

### 3. Install the bundle

In DSH, open **Plugins** > **Add plugin** and select this repository directory. The bundle adds provider route `local-cache`, whose configured model alias is `cached-model`.

### 4. Select and test the route

In DSH **Models** settings, select the `local-cache` provider and `cached-model`. Start a test session and send an identical request twice. Confirm in LiteLLM logs/metrics that the second call is a cache hit. Do not assume a response is cached until the proxy reports it.

## Customize the upstream

Upstream model/provider settings belong in LiteLLM. Keep `model_name: cached-model` in LiteLLM aligned with model `id: cached-model` in `cordis.patch.yml`. If you rename the alias or change the proxy port, update both relevant configurations. Check the upstream's context and output limits; the DSH example currently declares a 32,768-token context and 4,096-token output limit.

For details on cache types, exact-match semantics, cache controls, and limitations, see [LiteLLM caching documentation](https://docs.litellm.ai/docs/proxy/caching). LiteLLM distinguishes response caching from provider-side [prompt caching](https://docs.litellm.ai/docs/completion/prompt_caching).

## Troubleshooting

- **Connection refused:** ensure LiteLLM is running on `127.0.0.1:4000` and the route's `baseURL` matches.
- **Unauthorized:** set the same `LITELLM_MASTER_KEY` in LiteLLM and DSH's credential store.
- **Unknown model:** make sure the LiteLLM `model_name` matches DSH's alias `cached-model` and correct the upstream model/provider string.
- **No cache hit:** verify the full request is identical and LiteLLM's cache configuration loaded. Streaming/tool-call requests can have different behavior; inspect logs and test the exact workflow.
- **Cache disappeared:** this example is in-memory; restarting LiteLLM clears it.

## Contributing

Please search existing issues and open an issue first to discuss bugs or proposed changes. Then send a pull request that links the issue (for example, `Fixes #12`). See [`CONTRIBUTING.md`](CONTRIBUTING.md), [`AGENTS.md`](AGENTS.md), and the pull request template. Never include real credentials, private prompts, or cached response data in issues or test fixtures.

## License

Distributed under the [MIT License](LICENSE).
