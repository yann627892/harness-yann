/* Harness Maxxing service worker — hand-written, no dependency.
 * Built by the `maxxing-sw` Vite plugin (vite.config.ts): the VERSION and PRECACHE placeholders are replaced at
 * build time, so every build gets its own cache names and the browser sees a new sw.js (update flow).
 *
 * Strategies
 *   navigations (HTML)      network-first, never cached (index.html is no-store) → offline.html on failure
 *   /assets/* (hashed)      cache-first (immutable), filled at install (app shell) and on demand (lazy chunks)
 *   other static files      stale-while-revalidate (icons, fonts, manifest, favicon)
 *   /api/*, /ext/*, non-GET, cross-origin   never touched (straight to the network)
 *
 * Web Push ("Harness has finished", server/maxxing/webpush.py): the server sends an EMPTY push; the worker then asks
 * POST /api/push/pending (same origin, the app's cookie) what to show, one notification per session or per event of
 * the Notifications feed (with its Allow / Deny buttons when it waits for an answer); a tap opens it.
 */
const VERSION = "a4c8f03ab052"
const PRECACHE = ["/assets/index-BenRgb-Z.js","/assets/rolldown-runtime-hePW80VL.js","/assets/vendor-react-CATZNyVw.js","/assets/react-s_M-MANu.js","/assets/middleware-BFT4dOcN.js","/assets/ui-DmfZmuUs.js","/assets/vendor-router-F1-Nho83.js","/assets/vendor-query-CthOliPc.js","/assets/media-BcAEtZ7i.js","/assets/pwa-B6JZT-QA.js","/assets/files-fLTtG_uJ.js","/assets/toast-BUnKUZeY.js","/assets/vendor-ui-frGWvPt-.js","/assets/agents-uQ3HR2bL.js","/assets/queries-DYxVsX0P.js","/assets/prefetchIdle-6e06EHh7.js","/assets/createLucideIcon-BWohsRmo.js","/assets/icon-I9CzvOs8.js","/assets/app-window-BkudO11T.js","/assets/archive-BpqJxdNs.js","/assets/arrow-right-Djiw9YsL.js","/assets/bell-Dd7NupxB.js","/assets/book-open-CHtiQT6r.js","/assets/bot-BwRRiF4v.js","/assets/boxes-DDmrN53x.js","/assets/brain-CiT7C-oD.js","/assets/bug-B_KExD4u.js","/assets/calendar-clock-DNY0ItI3.js","/assets/calendar-days-Ay4Y6t43.js","/assets/chart-column-bZ9P8NMg.js","/assets/check-Ce_XXrw7.js","/assets/circle-check-DR0nlpwJ.js","/assets/clapperboard-thD1V3Ay.js","/assets/clock-V-WCQC3C.js","/assets/cloud-erlKpJTy.js","/assets/code-xml-B-AUaD4q.js","/assets/cpu-CzSjzaYx.js","/assets/credit-card-D_KwtjWD.js","/assets/network-Xtk2ILCf.js","/assets/download-DMEXmrGI.js","/assets/external-link-B5jO8LeV.js","/assets/eye-DUILmUaV.js","/assets/file-plus-DZytb5Mt.js","/assets/file-text-Bl6VhKY6.js","/assets/file-BwJ2NQ50.js","/assets/flag-BpOSXpy9.js","/assets/folder-open-D5GQqdU9.js","/assets/folder-plus-DgML1MwB.js","/assets/folder-CTEOz3Vb.js","/assets/funnel-wOaUQ27Y.js","/assets/gauge-B2N1qMEe.js","/assets/git-branch-C7GPyGy4.js","/assets/globe-CXIVVOLc.js","/assets/graduation-cap-BLtH8BUi.js","/assets/hammer-COvDf0iV.js","/assets/memory-stick-CoDPYTQH.js","/assets/house-UMc9I72J.js","/assets/image-DFcP5DZ0.js","/assets/inbox-BtZ27936.js","/assets/info-DlUy4DFu.js","/assets/star-yrBPX8qI.js","/assets/layout-grid-DyaMCocJ.js","/assets/lightbulb-CQaUpxxZ.js","/assets/list-checks-BGAbtaVJ.js","/assets/list-QX2uFR5T.js","/assets/lock-vGOfAKRW.js","/assets/mail-DMRoXRCU.js","/assets/message-circle-5Y1wS3Vx.js","/assets/message-square-DvkCoqMn.js","/assets/messages-square-qQGzwClZ.js","/assets/mic-CH5zqDPn.js","/assets/monitor-Cxc4vD6J.js","/assets/moon-zV53Hr57.js","/assets/notebook-pen-CI1-FGr2.js","/assets/sun-BBHgSVim.js","/assets/pencil-BG6qn7w-.js","/assets/play-QfQcUdvv.js","/assets/plug-DVaORTQt.js","/assets/plus-DTl94VdC.js","/assets/refresh-cw-3o8Ba6a0.js","/assets/rotate-ccw-clock-EbhM_3V2.js","/assets/rss-deC_byDi.js","/assets/search-dO70a0DZ.js","/assets/send-BGlBf10y.js","/assets/server-A25Az3-2.js","/assets/shopping-bag-DJSISlmb.js","/assets/sparkles-DSNP7L7z.js","/assets/tag-AYaJmPCk.js","/assets/terminal-CeHqZN5m.js","/assets/timer-CDWRRe24.js","/assets/trash-BPUR48QQ.js","/assets/triangle-alert-BottcIUy.js","/assets/upload-Dz_nXQKs.js","/assets/user-CzlODmnn.js","/assets/users-round-CoB8zg0B.js","/assets/users-D3ppgM4p.js","/assets/wrench-Bt8aNqiy.js","/assets/x-BpV09p2K.js","/assets/zap-DKRK2Bb9.js","/assets/utils-BxrHj0Na.js","/assets/chevron-right-B1DLb8VQ.js","/assets/HealthIndicator-DAs1QnYQ.js","/assets/circle-alert-Ktqf3ttj.js","/assets/eye-off-CWrEtdPJ.js","/assets/undo-2-V8bDMTyW.js","/assets/button-DIzWN7qr.js","/assets/spinner-D9LQkRJk.js","/assets/badge-Cau4M9TZ.js","/assets/dialog-Dtol3yl8.js","/assets/sheet-drag-BV0WPqD0.js","/assets/popover-v1iaVJcz.js","/assets/tooltip-CoVqjPI4.js","/assets/skeleton-CT82a7OL.js","/assets/presence-BQ1Hbx7d.js","/assets/progress-DFhACIZZ.js","/assets/sensitive-Dtach9cl.js","/assets/nav-B8jsyOSI.js","/assets/building-complex-NsSmJito.js","/assets/JarvisIcon-DNaAxqCG.js","/assets/format-BQgQerYt.js","/assets/index-BDef8FgU.css","/assets/inter-latin-wght-normal-Dx4kXJAl.woff2"]
const SHELL = `mx-shell-${VERSION}`
const ASSETS = `mx-assets-${VERSION}`
const OFFLINE = '/offline.html'

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const shell = await caches.open(SHELL)
      await shell.addAll([OFFLINE, '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png'])
      const assets = await caches.open(ASSETS)
      await assets.addAll(PRECACHE)
      // First install: take over immediately. Updates wait for the page to ask (SKIP_WAITING).
      if (!self.registration.active) await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([SHELL, ASSETS])
      for (const k of await caches.keys()) if (k.startsWith('mx-') && !keep.has(k)) await caches.delete(k)
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable().catch(() => {})
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting()
  if (event.data && event.data.type === 'VERSION') event.ports[0] && event.ports[0].postMessage(VERSION)
})

const bypass = (url) => url.pathname.startsWith('/api/') || url.pathname === '/api' || url.pathname.startsWith('/ext/') || url.pathname === '/sw.js'

// Shared to the installed app from another one (manifest share_target: a photo, a file, a link, a text): kept in a
// cache of this browser, then the app opens a new session with it (web/src/pwa/share.ts). Nothing is sent before the
// user sends the message.
const SHARE = 'mx-share'
const keepShare = async (req) => {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  try {
    const form = await req.formData()
    const files = form.getAll('files').filter((f) => f && typeof f === 'object' && 'name' in f).slice(0, 10)
    const words = ['title', 'text', 'url'].map((k) => String(form.get(k) || '').trim()).filter((v, i, a) => v && a.indexOf(v) === i)
    // One cache per share, named in the redirect: a second share arriving while the app reads the first one
    // neither replaces nor deletes it (web/src/pwa/share.ts)
    const cache = await caches.open(`${SHARE}-${id}`)
    for (let i = 0; i < files.length; i++) await cache.put(`/__share/${i}`, new Response(files[i]))
    await cache.put('/__share/meta', new Response(JSON.stringify({ text: words.join('\n'), files: files.map((f) => ({ name: f.name || 'file', type: f.type || '' })) })))
  } catch (e) {
    /* nothing kept: the app opens anyway */
  }
  return Response.redirect(`/sessions?shared=${id}`, 303)
}

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method === 'POST' && new URL(req.url).origin === self.location.origin && new URL(req.url).pathname === '/share') {
    event.respondWith(keepShare(req))
    return
  }
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin || bypass(url)) return

  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const preload = await event.preloadResponse
          if (preload) return preload
          return await fetch(req)
        } catch (e) {
          return (await caches.match(OFFLINE)) || new Response('You are offline - the server could not be reached.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
        }
      })(),
    )
    return
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(ASSETS)
        const hit = await cache.match(req)
        if (hit) return hit
        const res = await fetch(req)
        if (res.ok && !(res.headers.get('content-type') || '').startsWith('text/html'))
          cache.put(req, res.clone()).catch(() => {})
        return res
      })(),
    )
    return
  }

  // Other same-origin static files (icons, fonts, manifest…): stale-while-revalidate.
  // Anything without a file extension or ending in .html is left to the network (SPA routes, documents).
  if (!/\.[a-z0-9]+$/i.test(url.pathname) || url.pathname.endsWith('.html')) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(SHELL)
      const hit = await cache.match(req)
      const net = fetch(req)
        .then((res) => {
          if (res.ok && res.type === 'basic') cache.put(req, res.clone()).catch(() => {})
          return res
        })
        .catch(() => hit || Response.error())
      if (hit) {
        event.waitUntil(net.catch(() => {}))
        return hit
      }
      return net
    })(),
  )
})

// ---- Web Push --------------------------------------------------------------------------------------------
const deviceId = async (endpoint) => {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint))
  return Array.from(new Uint8Array(h)).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16)
}

self.addEventListener('push', (event) => {
  event.waitUntil(
    (async () => {
      let items = null // null = the server could not be asked: a generic notification (every push must show one)
      try {
        const sub = await self.registration.pushManager.getSubscription()
        if (sub) {
          const r = await fetch('/api/push/pending', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json', 'X-Maxxing': '1' },
            body: JSON.stringify({ device: await deviceId(sub.endpoint) }),
          })
          if (r.ok) items = (await r.json()).items || []
        }
      } catch (e) {
        items = null
      }
      if (items && !items.length) return // already shown by a push that came before this one
      // The page being looked at rings by itself (toast), except on iOS where every push must show a notification.
      const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      if (items && !/iPad|iPhone|iPod/.test(self.navigator.userAgent) && wins.some((c) => c.visibilityState === 'visible' && c.focused)) return
      for (const m of items || [{ title: 'Harness', body: '', url: '/', tag: 'mx-push' }]) {
        await self.registration.showNotification(m.title, {
          body: m.body,
          tag: m.tag || undefined,
          icon: '/icons/icon-192.png',
          badge: '/icons/icon-192.png',
          data: { url: m.url || '/', event: m.event || 0 },
          // the buttons of a request waiting for an answer (Android and computers; an iPhone shows none: a tap opens it)
          ...(m.event && m.actions && m.actions.length ? { actions: m.actions.map((a) => ({ action: a.id, title: a.label })), requireInteraction: true } : {}),
        })
      }
    })(),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const data = event.notification.data || {}
  const url = new URL(data.url || '/', self.location.origin)
  if (url.origin !== self.location.origin) return
  event.waitUntil(
    (async () => {
      // A button (Allow, Deny...): answer the event of the feed from here. Not signed in any more, or it failed:
      // open the app on it instead, the answer is given there.
      if (event.action && data.event) {
        try {
          const r = await fetch(`/api/feed/${data.event}/act/${encodeURIComponent(event.action)}`, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'X-Maxxing': '1' },
          })
          if (r.ok) return
        } catch (e) {
          /* opened below */
        }
      }
      const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const open = wins.find((c) => new URL(c.url).origin === url.origin)
      if (open) {
        await open.focus().catch(() => {})
        if ('navigate' in open) await open.navigate(url.href).catch(() => {})
      } else await self.clients.openWindow(url.href)
    })(),
  )
})
