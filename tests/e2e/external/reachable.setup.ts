import { test } from '@playwright/test';
import { hasSquareKeys } from '../support/env';

// These run before the external tests. If a service is down, they say so here
// instead of letting a test fail in a way that looks like a bug.

async function request(url: string, headers: Record<string, string> = {}) {
  let problem = '';
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(url, {
        headers,
        signal: AbortSignal.timeout(10_000)
      });
      if (response.status < 500) return response;
      problem = `it answered with status ${response.status}`;
    } catch (error) {
      problem = String((error as Error).cause ?? error);
    }
  }
  throw new Error(`${url}: ${problem}`);
}

const unreachable = (service: string, cause: unknown) =>
  new Error(
    `Couldn't reach ${service}. This probably isn't caused by your change. Try again later.\n(${(cause as Error).message})`
  );

test("Square's sandbox can be reached", async () => {
  if (!hasSquareKeys && process.env.E2E_REQUIRE_SQUARE === 'true')
    throw new Error('Square sandbox details are missing from CI.');
  test.skip(!hasSquareKeys, 'No Square sandbox details are set.');

  const [api] = await Promise.all([
    request('https://connect.squareupsandbox.com/v2/locations', {
      Authorization: `Bearer ${process.env.SQUARE_ACCESS_TOKEN}`
    }),
    request('https://sandbox.web.squarecdn.com/v1/square.js')
  ]).catch((error) => {
    throw unreachable("Square's sandbox", error);
  });
  if (api.status === 401)
    throw new Error(
      'Square rejected the sandbox access token. Check SQUARE_ACCESS_TOKEN.'
    );
});

test('Cloudflare can be reached', async () => {
  await request('https://challenges.cloudflare.com/turnstile/v0/api.js').catch(
    (error) => {
      throw unreachable('Cloudflare', error);
    }
  );
});
