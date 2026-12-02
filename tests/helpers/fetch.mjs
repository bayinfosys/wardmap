// A stand-in for globalThis.fetch, so no test touches the network.
//
//   const calls = stubFetch([{ body: {...} }, { status: 404 }]);
//
// Each request takes the next canned response, a real Response with that
// status (200 by default) and JSON body, and is recorded in calls as
// { url, options }. A request with no response left fails the test.
// Importing this file restores the real fetch after every test.
import { afterEach } from 'node:test';

const realFetch = globalThis.fetch;

export function stubFetch(responses) {
  const calls = [];
  const queue = responses.slice();
  globalThis.fetch = async function (url, options) {
    calls.push({ url: String(url), options: options });
    if (!queue.length) throw new Error('unexpected request: ' + url);
    const r = queue.shift();
    return new Response(JSON.stringify(r.body === undefined ? null : r.body), {
      status: r.status || 200,
      headers: { 'Content-Type': 'application/json' }
    });
  };
  return calls;
}

export function restoreFetch() {
  globalThis.fetch = realFetch;
}

afterEach(restoreFetch);
