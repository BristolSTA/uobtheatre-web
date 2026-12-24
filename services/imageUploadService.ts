import useAuthStore from '@/store/auth';
import { silentErrorHandler } from '~~/utils/misc';

export default async function (file: File, name: string | undefined) {
  const endpoint = useRuntimeConfig().public.api.uploadEndpoint;
  const authStore = useAuthStore();
  const formData = new FormData();
  const token = await authStore.getToken();

  formData.append('file', file, name);
  try {
    // No Content-Type: the browser has to set it, so that it includes the form boundary
    return await $fetch<{ global_id: string }>(endpoint, {
      method: 'POST',
      body: formData,
      headers: { Authorization: `JWT ${token}` }
    });
  } catch (e) {
    silentErrorHandler(e);
    return null;
  }
}
