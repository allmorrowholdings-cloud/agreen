import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
function worker(scope: string) {
  const deleted: string[] = [], precached: Request[] = [];
  const handlers = new Map<string, (event: any) => void>();
  let unregistered = false;
  runInNewContext(source, {
    URL, Request, Response,
    self: {
      registration: {scope, unregister() {unregistered = true;}},
      addEventListener(name: string, callback: (event: any) => void) {handlers.set(name, callback);}
    },
    fetch: async () => {throw new Error('offline');},
    caches: {
      keys: async () => ['agreen-public-v0', 'agreen-public-v1', 'awork-static', 'cirquvo-public-v3'],
      delete: (key: string) => deleted.push(key),
      open: async () => ({
        add: (request: Request) => precached.push(request),
        match: () => new Response('offline')
      })
    }
  });
  return {handlers, deleted, precached, unregistered: () => unregistered};
}
test('scoped worker precaches only the anonymous offline document and removes only its old caches', async () => {
  const w = worker('https://example.test/aGreen/');
  let pending: Promise<unknown>;
  const event = {waitUntil(p: Promise<unknown>) {pending = p;}};
  w.handlers.get('install')!(event);
  await pending!;
  assert.deepEqual(w.precached.map(r => [r.url, r.credentials]), [['https://example.test/aGreen/offline.html','omit']]);
  w.handlers.get('activate')!(event);
  await pending!;
  assert.deepEqual(w.deleted, ['agreen-public-v0']);
  assert.equal(w.unregistered(), false);
});
test('root worker retires only its legacy cache and passes all fetches through', async () => {
  const w = worker('https://example.test/');
  let pending: Promise<unknown>;
  w.handlers.get('activate')!({waitUntil(p: Promise<unknown>) {pending = p;}});
  await pending!;
  assert.deepEqual(w.deleted, ['cirquvo-public-v3']);
  assert.equal(w.unregistered(), true);
  w.handlers.get('fetch')!({request: {}, respondWith: assert.fail});
});
test('API, payments, mutations and sibling app requests bypass the scoped cache', () => {
  const w = worker('https://example.test/aGreen/');
  for (const [path, method, mode] of [['aGreen/api/payments','GET','cors'],['aGreen/orders','POST','navigate'],['aWork/orders','GET','navigate']]) {
    w.handlers.get('fetch')!({request: {url:'https://example.test/'+path,method,mode}, respondWith: assert.fail});
  }
});
