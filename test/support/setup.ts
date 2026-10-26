import { afterAll, afterEach, beforeAll } from 'vitest';
import { setupServer } from 'msw/node';
import { graphql } from 'msw/graphql';

/**
 * Sets up a MSW server for all tests, and resets handlers between tests.
 *
 * To add handlers for a specific test, import { server } from here.
 * Then use server.use(...handlers) to add handlers for that test.
 *
 * e.g.:
 *  import { server, api } from '#testSupport/setup';
 *
 *  server.use([
 *    api.query('Production', () => {
 *    return HTTPResponse.json({
 *      ...
 *    });
 *  ]);
 *
 * You can use Generics from fixtures/support to easily generate these responses
 *
 */

export const server = setupServer();

export const api = graphql.link('http://localhost:8000/graphql');

// Start server before all tests
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));

// Close server after all tests
afterAll(() => server.close());

// Reset handlers after each test for test isolation
afterEach(() => server.resetHandlers());
