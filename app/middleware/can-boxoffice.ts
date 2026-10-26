import useAuthStore from '~/stores/auth';

export default defineNuxtRouteMiddleware(() => {
  const authStore = useAuthStore();
  if (!authStore.hasPermission('boxoffice_open')) {
    return navigateTo('/');
  }
});
