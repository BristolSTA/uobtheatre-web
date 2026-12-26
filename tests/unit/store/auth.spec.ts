import { flushPromises } from '@vue/test-utils';
import cookie from 'js-cookie';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import publicConfig from '@/config.public';
import { useRevokeTokenMutationMutation } from '@/graphql/codegen/operations.generated';
import useAuthStore from '@/store/auth';
import useBoxOfficeStore from '@/store/box-office';

vi.mock('@/graphql/codegen/operations.generated', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useRevokeTokenMutationMutation: vi.fn()
}));

const { refreshTokenKey, rememberKey } = publicConfig().auth;

describe('Auth Store', () => {
  const mutate = vi.fn();
  const onLogout = vi.fn();

  beforeEach(() => {
    setActivePinia(createPinia());
    vi.stubGlobal('useRuntimeConfig', () => ({ public: publicConfig() }));
    vi.stubGlobal('useApollo', () => ({ onLogout }));
    vi.stubGlobal('navigateTo', vi.fn());

    mutate.mockReset().mockResolvedValue({});
    onLogout.mockReset().mockResolvedValue(undefined);
    vi.mocked(useRevokeTokenMutationMutation).mockReturnValue({
      mutate
    } as any);

    cookie.set(refreshTokenKey, 'my-token');
  });

  afterEach(() => {
    cookie.remove(refreshTokenKey);
  });

  it('revokes the refresh token on logout', async () => {
    await useAuthStore().logout();

    expect(useRevokeTokenMutationMutation).toHaveBeenCalledWith({
      variables: { refreshToken: 'my-token' }
    });
    expect(mutate).toHaveBeenCalledOnce();
    expect(cookie.get(refreshTokenKey)).toBeUndefined();
    expect(onLogout).toHaveBeenCalledOnce();
  });

  it('still logs out if the refresh token cannot be revoked', async () => {
    mutate.mockRejectedValue(new Error('Network error'));

    await useAuthStore().logout();

    expect(cookie.get(refreshTokenKey)).toBeUndefined();
    expect(onLogout).toHaveBeenCalledOnce();
  });

  it('does not wait for the refresh token to be revoked to log out', async () => {
    mutate.mockReturnValue(new Promise(() => {}));

    useAuthStore().logout();
    await flushPromises();

    expect(cookie.get(refreshTokenKey)).toBeUndefined();
    expect(onLogout).toHaveBeenCalledOnce();
  });

  it('does not revoke anything if there is no refresh token', async () => {
    cookie.remove(refreshTokenKey);

    await useAuthStore().logout();

    expect(mutate).not.toHaveBeenCalled();
    expect(onLogout).toHaveBeenCalledOnce();
  });

  it('does not revoke the refresh token in lockdown mode', async () => {
    useBoxOfficeStore().lockdownMode = true;

    await useAuthStore().logout();

    expect(mutate).not.toHaveBeenCalled();
    expect(cookie.get(refreshTokenKey)).toEqual('my-token');
  });

  it('keeps remembering the user each time the refresh token is swapped', () => {
    cookie.set(rememberKey, 'true');
    const setCookie = vi.spyOn(cookie, 'set');

    useAuthStore().setRefreshToken('new-token');

    expect(setCookie).toHaveBeenCalledWith(
      rememberKey,
      'true',
      expect.objectContaining({ expires: 30 })
    );
    cookie.remove(rememberKey);
  });

  it.each([
    ['https:', true],
    ['http:', false]
  ])('stores the refresh token over %s', (protocol, secure) => {
    vi.stubGlobal('location', { protocol });
    const setCookie = vi.spyOn(cookie, 'set');

    useAuthStore().setRefreshToken('new-token', true);

    expect(setCookie).toHaveBeenCalledWith(refreshTokenKey, 'new-token', {
      expires: 30,
      sameSite: 'Strict',
      secure
    });
    vi.unstubAllGlobals();
  });
});
