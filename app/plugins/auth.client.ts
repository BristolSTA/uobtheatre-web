import useAuthStore from '~/stores/auth';
import useBoxOfficeStore from '~/stores/box-office';

export default defineNuxtPlugin(async () => {
  const authStore = useAuthStore();
  const boxOfficeStore = useBoxOfficeStore();

  // Attempt a silent refresh on load
  await authStore.refreshUsingToken();

  // Reload box office
  boxOfficeStore.rememberState();

  // Listen for log-off via another tab
  window.addEventListener('storage', (event) => {
    if (event.key === 'logout' && authStore.isLoggedIn) {
      authStore.logout(false);
    }
  });
});
