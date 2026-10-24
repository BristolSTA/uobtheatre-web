import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:3000',
    watchForFileChanges: false,
    supportFile: './test/e2e/support/index.js',
    specPattern: './test/e2e/specs/**/*.cy.js'
  }
});
