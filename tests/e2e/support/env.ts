/** Where the test stack is. A dev container reaches it through its host machine. */
export const HOST = process.env.E2E_HOST || 'localhost';
export const SITE_URL = 'http://localhost:3100';
export const API_URL = `http://${HOST}:9100`;
export const MAIL_URL = `http://${HOST}:8125`;

export const DATABASE = {
  host: HOST,
  port: 5433,
  user: 'postgres',
  password: 'postgres'
};

/** The tests must never load Square's production payment form. */
export function sandboxAppId(value: string | undefined): string {
  if (!value) return 'sandbox-placeholder';
  if (!value.startsWith('sandbox-'))
    throw new Error(
      'SQUARE_APP_ID must be a sandbox ID (starting with "sandbox-") to run the end-to-end tests.'
    );
  return value;
}

export const hasSquareKeys = Boolean(
  process.env.SQUARE_ACCESS_TOKEN &&
  process.env.SQUARE_APP_ID &&
  process.env.SQUARE_LOC_ID
);
