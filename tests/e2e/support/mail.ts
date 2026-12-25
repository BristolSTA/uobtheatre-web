import { MAIL_URL } from './env';

type Summary = { ID: string; Created: string };

const getJson = async (path: string) =>
  (await fetch(`${MAIL_URL}/api/v1/${path}`)).json();

/**
 * Waits up to 15 seconds for an email to `to`, sent after `since`, that has a
 * link whose path starts with `pathPrefix`. Returns that path without its
 * domain, because the API's links don't point at the test site.
 */
export async function linkFromEmail({
  to,
  since,
  pathPrefix
}: {
  to: string;
  since: Date;
  pathPrefix: string;
}): Promise<string> {
  const deadline = Date.now() + 15_000;
  do {
    const query = encodeURIComponent(`to:${to}`);
    const { messages }: { messages: Summary[] } = await getJson(
      `search?query=${query}`
    );
    for (const { ID, Created } of messages) {
      if (new Date(Created) < since) continue;
      const { HTML } = await getJson(`message/${ID}`);
      // Some emails show the link as plain text
      for (const [link] of HTML.matchAll(/https?:\/\/[^\s"<]+/g)) {
        const path = URL.canParse(link) && new URL(link).pathname;
        if (path && path.startsWith(pathPrefix)) return path;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  } while (Date.now() < deadline);
  throw new Error(`No email to ${to} with a link to ${pathPrefix} arrived.`);
}
