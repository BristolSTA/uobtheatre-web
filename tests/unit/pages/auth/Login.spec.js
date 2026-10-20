import { expect, describe, it, beforeEach } from 'vitest';
import { mount } from '#testSupport/helpers';

import AuthBox from '@/components/auth/AuthBox.vue';
import Login from '@/pages/login/index.vue';

describe('Login', function () {
  let loginComponent, authBoxComponent, router;

  beforeEach(async () => {
    loginComponent = await mount(Login, {
      shallow: false,
      routeInfo: {},
      global: {
        stubs: [AuthBox]
      }
    });
    authBoxComponent = loginComponent.findComponent(AuthBox);
    router = useRouter();
  });

  it('contains an auth box', () => {
    expect(authBoxComponent.exists()).toBeTruthy();
    expect(authBoxComponent.props('loginMode')).toBeTruthy();
  });

  it('doesnt react to switch to login if already on login', async () => {
    await authBoxComponent.vm.$emit('go-login');
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('reacts to switch to signup', async () => {
    await authBoxComponent.vm.$emit('go-signup');
    expect(router.replace).toHaveBeenCalledWith('/signup');
  });
});
