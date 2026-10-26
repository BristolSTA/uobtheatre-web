import publicConfig from './config.public';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

// Define CSS Files to Bundle
const cssFiles = [
  '@fortawesome/fontawesome-svg-core/styles.css',
  'leaflet/dist/leaflet.css'
];

// If we are NOT testing (cypress), we push the app styles
if (process.env.MODE !== 'test') cssFiles.push('~/assets/css/main.css');

export default defineNuxtConfig({
  devtools: { enabled: true },
  // Enable experimental features
  experimental: {
    emitRouteChunkError: 'automatic'
  },

  // Set headers required for browser profiling
  routeRules: {
    '/**': {
      headers: { 'Document-Policy': 'js-profiling' }
    }
  },

  alias: {
    // Alias to help imports in tests, only in Nuxt app context
    '#testSupport': fileURLToPath(new URL('./test/support', import.meta.url))
  },

  // Define third party plugins/modules we are using
  modules: [
    '@nuxtjs/apollo',
    '@pinia/nuxt',
    '@nuxt/ui',
    '@nuxt/scripts',
    '@nuxtjs/turnstile',
    '@sentry/nuxt/module',
    '@nuxt/eslint',
    '@nuxt/test-utils/module'
  ],

  // Define the runtime config
  runtimeConfig: {
    public: publicConfig(),
    turnstile: {
      // The Turnstile dummy secret key - defaults every Turnstile request to pass
      // And outputs the dummy key XXXX.DUMMY.TOKEN.XXXX
      // See https://developers.cloudflare.com/turnstile/troubleshooting/testing/
      // Overriden by NUXT_TURNSTILE_SECRET_KEY in .env
      secretKey: '1x0000000000000000000000000000000AA'
    }
  },

  // Define app confiugration
  app: {
    head: {
      title: 'UOB Theatre | The Home Of Bristol Student Theatre',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          property: 'og:title',
          content: 'UOB Theatre'
        },
        {
          property: 'og:site_name',
          content: 'UOB Theatre'
        },
        {
          property: 'og:description',
          content:
            'From Aristophanes to Ayckbourn, from Puccini to pantomime, Bristol Student Theatre has it all. Find out about our performances, buy tickets, discover our societies and how to get involved, and sign up to our newsletter to stay updated with all the latest shows.'
        },
        {
          name: 'description',
          content:
            'From Aristophanes to Ayckbourn, from Puccini to pantomime, Bristol Student Theatre has it all. Find out about our performances, buy tickets, discover our societies and how to get involved, and sign up to our newsletter to stay updated with all the latest shows.'
        },
        {
          name: 'keywords',
          content:
            'bristol,student,theatre,performing,arts,university,winston,bristol su'
        }
      ],
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600&display=swap'
        },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Roboto+Mono:wght@360;600&display=swap'
        }
      ]
    }
  },

  // Set the CSS Files
  css: cssFiles,

  // Vite configuration
  vite: {
    plugins: [tailwindcss()]
  },

  // Disable Server-Side-Rendering
  ssr: false,

  // Configure Build Options
  build: {
    transpile: [
      '@fortawesome/vue-fontawesome',
      '@fortawesome/fontawesome-svg-core',
      '@fortawesome/free-regular-svg-icons',
      '@fortawesome/free-brands-svg-icons',
      '@vuepic/vue-datepicker'
    ]
  },

  // Configure Apollo (GraphQL) module
  apollo: {
    authType: 'JWT',
    tokenStorage: 'localStorage',
    clients: {
      default: {
        tokenName: publicConfig().auth.cookieName,
        httpEndpoint: publicConfig().api.graphqlEndpointInternal,
        browserHttpEndpoint: publicConfig().api.graphqlEndpoint
      }
    }
  },

  // Configure Turnstile
  turnstile: {
    // The Turnstile dummy testing key - defaults every Turnstile request to pass
    // And outputs the dummy key XXXX.DUMMY.TOKEN.XXXX
    // See https://developers.cloudflare.com/turnstile/troubleshooting/testing/
    // Overriden by NUXT_PUBLIC_TURNSTILE_SITE_KEY in .env
    siteKey: '1x00000000000000000000AA'
  },

  sourcemap: {
    client: true
  },

  // Nuxt UI configuration
  ui: {
    theme: {
      colors: ['primary', 'secondary', 'info', 'success', 'warning', 'error']
    },
    colorMode: false
  },

  typescript: {
    // Everything in ./app/ and ./test/nuxt/ is run in the Nuxt tsconfig context
    // Unit & E2E tests, as well as setup scripts for DevEnv tools, uses the Node tsconfig context
    // This is to prevent these tests seeming to allow Nuxt-specific auto-imports, which they don't when run!
    // vitest.config.mts forces the Node tsconfig context for unit tests, as they otherwise run outside either context
    nodeTsConfig: {
      compilerOptions: {
        paths: {
          // If you update these, also update vitest.config.mts to match
          '#testSupport/*': [
            fileURLToPath(new URL('./test/support/*', import.meta.url))
          ],
          '#app/*': [fileURLToPath(new URL('./app/*', import.meta.url))]
        }
      },
      include: ['../*.ts', '../test/support/**/*', '../test/unit/**/*']
    }
  },

  compatibilityDate: '2024-07-11'
});
