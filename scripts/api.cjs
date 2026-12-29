'use strict';
const { setTimeout: sleep } = require('node:timers/promises');

function api(repo, token, send = fetch, wait = sleep) {
  if (!token || !repo) throw new Error('Missing GitHub configuration');
  return async function request(path, method = 'GET', payload) {
    const url = 'https://api.github.com/repos/' + repo + path;
    for (let attempt = 0; ; attempt++) {
      let res;
      try {
        res = await send(url, {
          method, redirect: 'error', signal: AbortSignal.timeout(15000),
          headers: { authorization: 'Bearer ' + token, accept: 'application/vnd.github+json',
            'content-type': 'application/json', 'x-github-api-version': '2022-11-28' },
          body: JSON.stringify(payload)
        });
      } catch (error) {
        if (attempt >= 2 || method !== 'GET') throw error;
        await wait(1000 * 2 ** attempt);
        continue;
      }
      if (res.ok) return res.json();
      const { status, headers } = res;
      const limited = status === 429 || (status === 403 &&
        (headers.has('retry-after') || headers.get('x-ratelimit-remaining') === '0'));
      // Never replay a possibly successful write after a timeout or server error.
      const retryable = limited || (method === 'GET' && status >= 500);
      const delay = limited ? 1000 * (Number(headers.get('retry-after')) ||
        (headers.has('x-ratelimit-reset') ? Number(headers.get('x-ratelimit-reset')) - Date.now()/1000 : 60)) : 1000 * 2 ** attempt;
      if (!retryable || attempt >= 2 || delay > 60000)
        throw new Error(method + ' ' + path + ' HTTP ' + status);
      await wait(Math.max(1000, Math.ceil(delay)));
    }
  };
}
module.exports = { api };
