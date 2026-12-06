/**
 * This plugin is needed in the midpoint between transition from the Options API to the Composition API.
 * Nuxt Apollo (v5) currently only implements the vue apollo composable implemntation, meaining that for the options API smart queries do not work.
 * This file installs the option provider too.
 */

import { setContext } from '@apollo/client/link/context';
import {
  ApolloClient,
  ApolloLink,
  createHttpLink,
  InMemoryCache
} from '@apollo/client';
import { createApolloProvider } from '@vue/apollo-option';
import { DefaultApolloClient } from '@vue/apollo-composable';

export default defineNuxtPlugin((nuxtApp) => {
  const getAuth = async () => {
    const token = ref<string | null>(null);

    token.value = localStorage.getItem(
      useRuntimeConfig().public.auth.cookieName
    );

    if (!token.value) {
      return;
    }

    const authScheme = !!token.value?.match(/^[a-z]+\s/i)?.[0];

    if (authScheme) {
      return token.value;
    }

    return `JWT ${token.value}`;
  };

  const authLink = setContext(async (_, { headers }) => {
    const auth = await getAuth();

    if (!auth) {
      return;
    }

    return {
      headers: {
        ...headers,
        authorization: auth
      }
    };
  });

  const httpLink = createHttpLink({
    uri: useRuntimeConfig().public.api.graphqlEndpoint
  });

  const link = ApolloLink.from([authLink, httpLink]);

  const apolloClient = new ApolloClient({
    link,
    cache: new InMemoryCache()
  });

  nuxtApp.vueApp.provide(DefaultApolloClient, apolloClient);
  nuxtApp.vueApp.use(createApolloProvider({ defaultClient: apolloClient }));
});
