// Cache only the built static application shell. No audit data or API
// responses enter Cache Storage; workspace records remain in IndexedDB.
import {readdir,readFile,writeFile,stat} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
const root=resolve('dist')
const assetNames=await readdir(resolve(root,'assets'),{recursive:true})
const paths=['index.html','favicon.svg']
for(const name of assetNames){
 if((await stat(resolve(root,'assets',name))).isFile())paths.push('assets/'+name.replaceAll('\\','/'))
}
paths.sort()
const hash=createHash('sha256')
for(const name of paths){hash.update(name);hash.update(await readFile(resolve(root,name)))}
const version=hash.digest('hex').slice(0,16)
const worker=`const scope = new URL(self.registration.scope)
const prefix = 'ams-static-v1:' + scope.href + ':'
const cacheName = prefix + ${JSON.stringify(version)}
const files = ${JSON.stringify(paths)}.map(p => new URL(p, scope).href)
const allowed = new Set(files)
const index = new URL('index.html', scope).href
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    try { await cache.addAll(files.map(url => new Request(url, {cache:'reload'}))) }
    catch (error) { await caches.delete(cacheName); throw error }
  })())
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name)
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== scope.origin) return
  if (req.mode === 'navigate' && (url.pathname === scope.pathname || url.pathname === new URL(index).pathname)) {
    event.respondWith(fetch(req).catch(async () => (await (await caches.open(cacheName)).match(index)) || Response.error()))
    return
  }
  if (allowed.has(url.href) && url.href !== index) {
    event.respondWith((async () => (await (await caches.open(cacheName)).match(req)) || fetch(req))())
  }
})
`
await writeFile(resolve(root,'sw.js'),worker)
console.log('Generated offline application shell for '+paths.length+' static files.')
