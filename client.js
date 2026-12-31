window.__ModuleLoader__.load({
  id: '@local/dsh-litellm-cache-route',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useState } = React
    const metric = (text, names) => {
      for (const line of text.split(/\r?\n/)) {
        if (line.startsWith('#')) continue
        const key = line.split(/[ {]/)[0].toLowerCase()
        if (names.some((name) => key.includes(name))) {
          const value = Number(line.trim().split(/\s+/).pop())
          if (Number.isFinite(value)) return value
        }
      }
      return null
    }
    function CacheBadge() {
      const [url, setUrl] = useState('http://127.0.0.1:4000/metrics')
      const [seconds, setSeconds] = useState(15)
      const [data, setData] = useState({ hits: null, misses: null, error: false })
      const [settings, setSettings] = useState(false)
      useEffect(() => {
        let alive = true
        const load = async () => {
          try {
            const response = await fetch(url, { cache: 'no-store' })
            if (!response.ok) throw new Error('metrics')
            const text = await response.text()
            if (alive) setData({ hits: metric(text, ['cache_hit', 'cache_hits', 'cache_read']), misses: metric(text, ['cache_miss', 'cache_misses', 'cache_write']), error: false })
          } catch { if (alive) setData((old) => ({ ...old, error: true })) }
        }
        load()
        const timer = setInterval(load, Math.max(5, seconds) * 1000)
        return () => { alive = false; clearInterval(timer) }
      }, [url, seconds])
      const total = (data.hits || 0) + (data.misses || 0)
      const ratio = total ? Math.round((data.hits / total) * 100) : null
      const label = data.error ? 'Cache: metrics unavailable' : `Cache: ${data.hits ?? '—'} hits / ${data.misses ?? '—'} misses${ratio === null ? '' : ` (${ratio}%)`}`
      return h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, color: 'var(--dsw-alias-color-text-secondary)', fontSize: 12 } },
        h('span', { title: 'Read directly from the LiteLLM metrics endpoint' }, label),
        h('button', { type: 'button', onClick: () => setSettings(!settings), 'aria-expanded': settings, style: { border: 0, background: 'transparent', color: 'inherit', cursor: 'pointer' } }, 'Settings'),
        settings && h('span', { style: { display: 'inline-flex', gap: 4 } },
          h('input', { value: url, onChange: (event) => setUrl(event.target.value), 'aria-label': 'LiteLLM metrics URL', style: { width: 220 } }),
          h('input', { type: 'number', min: 5, value: seconds, onChange: (event) => setSeconds(Number(event.target.value) || 15), 'aria-label': 'Refresh interval seconds', style: { width: 55 } }),
        ),
      )
    }
    return { inject: ['slots'], apply(ctx) { ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({ name: 'conversation.composer.dock', id: 'litellm-cache-badge', order: 20 }, CacheBadge)) } }
  },
})
