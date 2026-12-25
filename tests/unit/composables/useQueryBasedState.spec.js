import { flushPromises } from '@vue/test-utils';
import { ref } from 'vue';
import { vi } from 'vitest';
import useQueryBasedState from '@/composables/useQueryBasedState';

describe('useQueryBasedState', () => {
  it('stops loading if its value cannot be loaded', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { value, loading } = useQueryBasedState(
      ref('booking-1'),
      (booking) => booking.id,
      () => Promise.reject(new Error('Failed to fetch'))
    );
    expect(loading.value).toBe(true);
    await flushPromises();
    expect(loading.value).toBe(false);
    expect(value.value).toBeUndefined();
  });
});
