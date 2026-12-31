# LiteLLM local response cache for DeepSeek Harness

An installable local DSH bundle that adds a separate `local-cache` provider route pointing to a LiteLLM proxy on `127.0.0.1:4000`. LiteLLM can return a cached response for an exact matching request; cache misses continue to your configured upstream model.

> **Status:** This is an integration example, not an official DSH or LiteLLM product. LiteLLM must be installed and started separately. The example has not been tested against every upstream provider or with every DSH workflow.

## What is cached?

This project configures LiteLLM's **exact-match response cache**, not provider-side prompt/KV caching. No embedding model or other model is needed for exact-match caching. The first matching request is sent upstream; subsequent identical requests may be served from cache. Changes to the request body typically result in a miss.

The supplied example uses LiteLLM's **Redis** backend so cache entries survive proxy restarts and are shared across worker processes and replicas. Redis (or a Redis-compatible service such as Valkey) must be running before you start LiteLLM.

- Cache data is persisted in Redis and is **not** cleared when the LiteLLM process restarts, as long as Redis keeps it.
- The cache is shared between worker processes and replicas that point at the same Redis instance.
- Entries expire according to the configured TTL (default: 1 hour in the sample).
- Treat cached prompts and responses as sensitive data. Redis stores serialized request and response data, so secure the Redis instance and its network path. Use a namespace unique to this deployment if Redis is shared with other environments or applications.
- Before relying on caching for tool/agent workflows, test streaming and cached tool-call behavior with your LiteLLM version and provider. A cached response can replay a previous model decision.

SQLite is **not** a native LiteLLM cache backend. For a single-host persistent cache without Redis, a Redis-protocol server such as Valkey is the supported path; see [LiteLLM's Redis and Valkey documentation](https://docs.litellm.ai/docs/proxy/caching_redis).

## Architecture

```text
DeepSeek Harness -- compatible API --> LiteLLM local proxy -- cache miss --> upstream model API
                                               |-- exact cache hit --> cached response
```

The bundle uses DSH's supported `@deepseek-ai/dsh-llm-pi-ai/provider` route. It adds `local-cache` without changing or intercepting other provider routes. Select the new route in DSH when you want to use it.

## Prerequisites

- A DSH installation compatible with this bundle (`0.4.0-rc.2` through the `0.4.x` range).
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
- `REDIS_HOST` and `REDIS_PORT`: Redis host and port for the persistent cache.
- `REDIS_PASSWORD`: Redis password, if your Redis requires authentication.

Do not commit secrets or put them in this repository. For a local PowerShell test, set the values in a private terminal session, then start LiteLLM:

```powershell
$env:UPSTREAM_BASE_URL = 'https://api.example.com/v1'
$env:UPSTREAM_API_KEY = 'YOUR_UPSTREAM_KEY'
$env:LITELLM_MASTER_KEY = 'YOUR_PRIVATE_PROXY_KEY'
$env:REDIS_HOST = '127.0.0.1'
$env:REDIS_PORT = '6379'
$env:REDIS_PASSWORD = 'YOUR_REDIS_PASSWORD'  # if required
litellm --config 'C:\path\to\litellm-config.yaml' --host 127.0.0.1
```

Replace all example values. Bind to `127.0.0.1`; do not expose this local proxy to an untrusted network. Keep this process running while DSH uses the route.

### 2. Add the LiteLLM key to DSH

The DSH route refers to a credential named `LITELLM_MASTER_KEY`. Add the **same** proxy key to DSH's credential settings for this reference. Do not put the key in `cordis.patch.yml` or commit it.

### 3. Install the bundle

In DSH, open **Plugins** > **Add plugin** and select this repository directory. The bundle adds provider route `local-cache`, whose configured model alias is `cached-model`.

### 4. Select and test the route

In DSH **Models** settings, select the `local-cache` provider and `cached-model`. Start a test session and send an identical request twice. Confirm in LiteLLM logs/metrics that the second call is a cache hit. Do not assume a response is cached until the proxy reports it.


### 5. View cache metrics

The bundle adds a small badge beside the conversation composer. It reads plain-text metrics from `http://127.0.0.1:4000/metrics` and shows hit/miss counts when the proxy exposes matching metric names. Use **Settings** beside the badge to change the metrics URL and refresh interval. If the endpoint is unavailable or exposes different names, the badge reports that metrics are unavailable; it does not infer cache hits from model text.

## Customize the upstream

Upstream model/provider settings belong in LiteLLM. Keep `model_name: cached-model` in LiteLLM aligned with model `id: cached-model` in `cordis.patch.yml`. If you rename the alias or change the proxy port, update both relevant configurations. Check the upstream's context and output limits; the DSH example currently declares a 32,768-token context and 4,096-token output limit.

For details on cache types, exact-match semantics, cache controls, and limitations, see [LiteLLM caching documentation](https://docs.litellm.ai/docs/proxy/caching). LiteLLM distinguishes response caching from provider-side [prompt caching](https://docs.litellm.ai/docs/completion/prompt_caching).

## Troubleshooting

- **Connection refused:** ensure LiteLLM is running on `127.0.0.1:4000` and the route's `baseURL` matches.
- **Unauthorized:** set the same `LITELLM_MASTER_KEY` in LiteLLM and DSH's credential store.
- **Unknown model:** make sure the LiteLLM `model_name` matches DSH's alias `cached-model` and correct the upstream model/provider string.
- **No cache hit:** verify the full request is identical and LiteLLM's cache configuration loaded. Streaming/tool-call requests can have different behavior; inspect logs and test the exact workflow.
- **Cache cleared:** with Redis, cache entries persist across LiteLLM restarts as long as Redis keeps them. Entries expire after the configured TTL (default: 1 hour).

## TTL and cache invalidation

### TTL (time-to-live)

The sample configures a global Redis TTL of 3600 seconds (1 hour) in `litellm-config.yaml`:

```yaml
litellm_settings:
  cache: true
  cache_params:
    type: redis
    ttl: 3600  # cache entries expire after 1 hour
    namespace: "litellm.cache.local-cache"
```

You can change this value, or set per-request TTL via the LiteLLM dynamic cache control `cache.ttl` in the request body (seconds). For example, using `extra_body={"cache": {"ttl": 60}}` caches that response for only 60 seconds. `s-maxage` limits how old a cached response may be when served.

### Cache invalidation

- **Per-request:** send `cache: { no-cache: true }` to bypass the cache lookup and get a fresh response, or `cache: { no-store: true }` to avoid writing to the cache.
- **Redis key deletion:** LiteLLM stores cached entries under the configured namespace (`litellm.cache.local-cache:` prefix by default). Use `redis-cli DEL "litellm.cache.local-cache:<cache-key>"` or LiteLLM's `/cache/delete` endpoint to evict specific entries. `cache: { namespace: "..." }` stores entries under a custom namespace for targeted invalidation.
- **Per-virtual-key controls:** LiteLLM can apply `ttl`, `s-maxage`, `no-cache`, or `no-store` to every request made with a virtual key by setting `metadata.cache` on that key.
- **Per-model controls:** Set `cache` under a model's `litellm_params` (for example `{ttl: 3600}` or `{no-cache: true}`) to control caching for every request routed to that deployment.

When a cached response is replayed, it can replay a prior tool-call decision. Always test streaming and tool-call workflows before relying on cache hits.

## Contributing

Please search existing issues and open an issue first to discuss bugs or proposed changes. Then send a pull request that links the issue (for example, `Fixes #12`). See [`CONTRIBUTING.md`](CONTRIBUTING.md), [`AGENTS.md`](AGENTS.md), and the pull request template. Never include real credentials, private prompts, or cached response data in issues or test fixtures.

## License

Distributed under the [MIT License](LICENSE).
