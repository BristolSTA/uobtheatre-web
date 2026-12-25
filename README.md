# uobtheatre-web

## About 🕵️‍♀️

This repository is the frontend for uobtheatre.com, the Shows and Events platform operated by Bristol STA for use by Bristol SU socieities.

## Geting started 🌟

If you are new to programming and/or the repository, we recommend you take a look at our [Beginners Guide](https://github.com/BristolSTA/uobtheatre-web/wiki/Beginners-Guide)

## Running

1. Run `yarn dev`
2. Visit [`http://localhost:3000`](http://localhost:3000) in your browser

You can now edit the project files, and the browser will reload the page automatically.

You can run `yarn lint [--fix]` to lint and fix files.

> By default, you won't be able to test out payments via Square until you add the **sandbox** Square access token to the env file at `.devcontainer/.env` and rebuild the docker container (F1 > Rebuild Container). You will need to get these details from the webmaster.

## Hints and Tips

- If you use the supplied Dev Containers, the API is automatically put up with the dev container on port 9000. In this way, you can access the [GraphQLi interface](localhost:9000/graphql/) and the [Django admin panel](localhost:9000/admin/). This project is setup to automatically expect the API to be running at `localhost:9000`. If it is not (or you want to use a different instance), add `API_BASE={API_URL}` into your `.env` file.

## Compiling and Deploying 🔨

This application targets a "static" site (frequently known as a SPA). It does not use the SSR or Universal app mode that is available with Nuxt.

To build on a standalone system:

1. Create the `.env` file from the example. Edit this as required.
2. Run `yarn generate`
3. Deploy the files from `/dist`

Checkout the `.env.example` file to see the environment variables to set/override

## Testing 👨‍💻

### Unit Tests

```
yarn test:unit
```

Add `--watch` to automatically re-run tests as you change files

### End-to-End tests

E2E tests examine the site in a real browser against a testing API instance. We use [Playwright](https://playwright.dev/docs/intro) for this, which is awesome.

To run E2E tests:

1. Stop `yarn dev` if it is running, because both use the same build folder.
2. Start the test stack: `yarn e2e:up`
3. Run the tests: `yarn test:e2e` (which runs all tests in `tests/e2e/core`)
4. When you have finished, stop the stack: `yarn e2e:down`

All E2E tests run in parallel at present, so bear this in mind when writing tests!

To start a test logged in, use `pageFor(users.someone)`. It logs in through the API, so only the Cloudflare tests use the login form.

Playwright advises against testing anything you don't control, but we do this to a minimal extent with **Cloudflare** (to test/handle Turnstile) and **Square** (to test payments, because this is so important). These live in `tests/e2e/external`, and are run during CI/CD but are **disabled locally by default**, though they can be run manually:

- `yarn test:e2e:cloudflare` will run Cloudflare tests: login, registration, password reset and resending the activation email
- `yarn test:e2e:square` will run Square tests
  - This will require a `SQUARE_ACCESS_TOKEN`, `SQUARE_LOC_ID` & `SQUARE_APP_ID` (see `.env.example`)
- `yarn test:e2e:external` will run them both

### Two-Lane CI/CD

When making changes to both the Web & API as part of one feature, use the same branch name on both repositories. This will cause GitHub to run checks against two versions of the API: that of your target (e.g. `develop`) and that of your API changes. PRs will still refuse to merge until their target version passes, but this will give you an indication of it that job will pass once the API PR is merged.
