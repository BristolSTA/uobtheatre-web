import type { BrowserContext } from '@playwright/test';
import publicConfig from '../../../config.public';
import { PASSWORD } from './data';
import { API_URL, SITE_URL } from './env';

const LOGIN = `mutation ($email: String!, $password: String!) {
  login(email: $email, password: $password) { refreshToken }
}`;

/** Logs in through the API, and saves the cookie that the site restores a login from. */
export async function logIn(context: BrowserContext, email: string) {
  const response = await fetch(`${API_URL}/graphql/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: LOGIN,
      variables: { email, password: PASSWORD }
    })
  });
  const body = await response.text();
  const refreshToken = JSON.parse(body).data?.login?.refreshToken;
  if (!refreshToken) throw new Error(`Couldn't log in as ${email}: ${body}`);

  await context.addCookies([
    {
      name: publicConfig().auth.refreshTokenKey,
      value: refreshToken,
      url: SITE_URL,
      sameSite: 'Strict'
    }
  ]);
}
