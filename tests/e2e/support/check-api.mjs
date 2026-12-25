// Stops the site from being built when the test stack isn't running
const url = `http://${process.env.E2E_HOST || 'localhost'}:9100/graphql/`;

try {
  await fetch(url);
} catch {
  console.error("The test API isn't running. Start it with `yarn e2e:up`.");
  process.exit(1);
}
