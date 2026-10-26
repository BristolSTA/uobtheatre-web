import useAuthStore from '~/stores/auth';

export default defineNuxtRouteMiddleware(() => {
  const authStore = useAuthStore();
  if (!authStore.isLoggedIn || !authStore.hasPermission('admin_open')) {
    return navigateTo('/');
  }
});
