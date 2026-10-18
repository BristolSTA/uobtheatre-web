import { defineStore } from 'pinia';
import cookie from 'js-cookie';
import { jwtDecode, type JwtPayload } from 'jwt-decode';
import {
  useLoginMutationMutation,
  useRefreshTokenMutationMutation,
  useRevokeTokenMutationMutation,
  LoadUserDetailsDocument,
  type AuthUserDetailsFragment,
  type LoadUserDetailsQuery,
  useRequestPasswordResetMutationMutation,
  useResetPasswordMutationMutation,
  useActiveAccountMutationMutation,
  useRegisterUserMutationMutation,
  useResendActivationMutationMutation,
  useAdminProductionUserPermissionsQuery,
  useAdminPerformanceProductionUserPermissionsQuery
} from '@/graphql/codegen/operations.generated';
import Errors from '~~/classes/Errors';
import ValidationError from '~~/errors/ValidationError';
import UnverifiedLoginError from '~~/errors/auth/UnverifiedLoginError';
import useBoxOfficeStore from './box-office';

let refreshTimer: NodeJS.Timeout | null;

const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as AuthUserDetailsFragment | null
  }),
  getters: {
    isLoggedIn: (state) => !!state.user
  },
  actions: {
    /**
     * Sets the auth user's details in the state
     * @param userDetails Object of user's details
     */
    setAuthUser(userDetails: AuthUserDetailsFragment) {
      this.user = userDetails;
    },

    async getToken(): Promise<string | undefined> {
      const { getToken } = useApollo();
      return (await getToken()) as string | undefined;
    },

    /**
     * Load user's details from the API
     */
    async loadUserDetails() {
      // Fetch from API without cache
      const { data } = await useAsyncQuery<LoadUserDetailsQuery>(
        LoadUserDetailsDocument,
        {
          fetchPolicy: 'no-cache'
        }
      );

      // If the user isn't returned, log out
      if (!data.value?.me) {
        return this.logout();
      }

      // Otherwise set the user in state
      this.user = data.value.me;
    },

    /**
     * Attempt to login the user with the provided details
     *
     * @param email The user's email
     * @param password The user's password
     * @param remember Whether the user would like to be remembered on this device
     * @param turnstileToken The Turnstile token for the user
     */
    async login(
      email: string,
      password: string,
      remember: boolean,
      turnstileToken: string
    ) {
      const loginData = await doMutation(
        useLoginMutationMutation({
          variables: { email, password, turnstileToken }
        }),
        'login'
      );

      // Check the user is verified
      if (!loginData.user?.verified) {
        throw new UnverifiedLoginError();
      }

      // Check we have the tokens we need
      if (!loginData.token || !loginData.refreshToken)
        throw new ValidationError(
          Errors.createFromMessage(
            'Invalid response recieved. Please try again'
          )
        );

      // Store the auth token & tell Apollo about our shiny new token
      await this.setToken(loginData.token);
      // Store the fresh token
      await this.setRefreshToken(loginData.refreshToken, remember);
      // Start queing a token refresh
      await this.queueRefresh();
      // Load user details
      await this.loadUserDetails();
    },

    async setToken(newToken: string) {
      const { onLogin } = useApollo();
      return onLogin(newToken);
    },

    /**
     * Refresh the user auth tokens and data using the exisiting token
     */
    async refreshUsingToken() {
      let currentRefreshToken;
      // If the user doesn't have a refresh token, we'll log them out
      if (!(currentRefreshToken = this.getRefreshToken())) {
        return this.logout();
      }

      // Use the refresh token to get a new token and refresh token
      const { mutate } = useRefreshTokenMutationMutation({
        variables: {
          refreshToken: currentRefreshToken
        }
      });

      const mutateResponse = await mutate();

      const authToken = mutateResponse?.data?.refreshToken?.token;
      const refreshToken = mutateResponse?.data?.refreshToken?.refreshToken;

      if (!authToken || !refreshToken) {
        return this.logout();
      }

      // Store the new tokens
      await this.setToken(authToken);
      await this.setRefreshToken(refreshToken);
      this.queueRefresh();

      // Load the user's details
      return this.loadUserDetails();
    },

    /**
     * Queue a refresh of the auth token
     */
    async queueRefresh() {
      // If the timer is defined, we'll make sure it is cleared
      if (refreshTimer) clearTimeout(refreshTimer);

      let nextSheduledRefreshSeconds = 1;

      const token = await this.getToken();
      if (token) {
        const { exp } = jwtDecode<JwtPayload>(token);
        // If the JWT contains an expiry, we'll refresh 30 seconds before (or in 1 second if refresh already due). If it doesn't, we'll refresh in 1 minute
        nextSheduledRefreshSeconds = Math.max(
          1,
          exp ? exp - Math.round(Date.now() / 1000) - 30 : 60
        );
      }

      // Schedule a refresh of the token
      refreshTimer = setTimeout(() => {
        refreshTimer = null;
        this.refreshUsingToken();
      }, nextSheduledRefreshSeconds * 1000);
    },

    /**
     * Stores the given refresh token, taking into account device-user remembering preference
     *
     * @param refreshToken The refresh token
     * @param remember Whether the user should be remembered on this device
     */
    setRefreshToken(
      refreshToken: string,
      remember: boolean | undefined = undefined
    ) {
      const runtimeConfig = useRuntimeConfig();
      const rememberLengthDays = 30; // Matches how long the API accepts an unused refresh token for

      // If the user wants to be remembered, we'll store a cookie to remember this preference (or renew it, if they've already told us)
      if (remember ?? this.isRemembering()) {
        cookie.set(runtimeConfig.public.auth.rememberKey, 'true', {
          expires: rememberLengthDays,
          sameSite: 'Strict'
        });
      } else if (
        remember === false &&
        cookie.get(runtimeConfig.public.auth.rememberKey)
      ) {
        // If they don't want to be remembered, and the remember cookie is set, we'll take this opertunitiy to remove it
        cookie.remove(runtimeConfig.public.auth.rememberKey);
      }

      // Finally, we'll set a cookie with the refresh token. If the user wants to be remembered, we'll make this expire in 30 days, otherwise it will expire with the session
      cookie.set(runtimeConfig.public.auth.refreshTokenKey, refreshToken, {
        expires: this.isRemembering() ? rememberLengthDays : undefined,
        sameSite: 'Strict',
        secure: window.location.protocol === 'https:' // Local development uses HTTP
      });
    },

    /**
     * Tells the API to stop accepting the given refresh token
     *
     * @param refreshToken The refresh token
     */
    async revokeRefreshToken(refreshToken: string) {
      try {
        const { mutate } = useRevokeTokenMutationMutation({
          variables: { refreshToken }
        });
        await mutate();
      } catch (error) {
        // The user is still logged out on this device
        console.error('Error revoking refresh token:', error);
      }
    },

    /**
     * Logout the user
     *
     * @param broadcast bool If true, we'll broadcast the logout to other windows on this PC (so if they log out in one tab, it will log them out in all tabs on that PC.)
     */
    async logout(broadcast = true) {
      // Check they are allowed to logout
      const boxOfficeStore = useBoxOfficeStore();
      if (boxOfficeStore.lockdownMode) return;

      const runtimeConfig = useRuntimeConfig();

      // Wipe store
      this.user = null;

      // Clear refresh timeout
      if (refreshTimer) clearTimeout(refreshTimer);

      // Revoke the refresh token, so that any copies of it stop working too. This isn't awaited, so a slow connection can't hold up the logout
      const refreshToken = this.getRefreshToken();
      if (refreshToken) this.revokeRefreshToken(refreshToken);

      // Remove cookies
      cookie.remove(runtimeConfig.public.auth.refreshTokenKey); // Remove fresh token cookie
      cookie.remove(runtimeConfig.public.auth.rememberKey); // Remove remember cookie

      // Take to homepage
      navigateTo('/');

      // Notify apollo
      const { onLogout } = useApollo();
      await onLogout();

      // Notify other windows
      if (broadcast)
        window.localStorage.setItem('logout', Date.now().toString());
    },

    /**
     * Request a password reset for an given email address
     *
     * @param email string Email address to request a reset for
     * @param turnstileToken The Turnstile token for the user
     */
    async requestPasswordReset(email: string, turnstileToken: string) {
      // Send the mutation to request the reset
      const { mutate } = useRequestPasswordResetMutationMutation({
        variables: {
          email,
          turnstileToken
        }
      });

      const mutateResponse = await mutate();
      const data = mutateResponse?.data?.sendPasswordResetEmail;

      // Check we got the data we asked for
      if (!mutateResponse || !data) {
        throw new ValidationError(
          Errors.createFromMessage('An unknown error occured')
        );
      }

      // If the mutation was not successful, throw the errors
      if (!data.success)
        throw new ValidationError(
          data.errors
            ? Errors.createFromAPI(data.errors)
            : 'An unknown error occured'
        );
    },

    /**
     * Reset an account password using a token
     *
     * @param resetToken The reset token
     * @param password The desired, new password
     * @param confirmedPassword Confirmation of the new password
     */
    async resetPassword(
      resetToken: string,
      password: string,
      confirmedPassword: string
    ) {
      const { mutate } = useResetPasswordMutationMutation({
        variables: {
          token: resetToken,
          password,
          confirmedPassword
        }
      });

      const mutateResponse = await mutate();
      const data = mutateResponse?.data?.passwordReset;

      // Check we got the data we wanted
      if (!data)
        throw new ValidationError(
          Errors.createFromMessage('An unknown error occured')
        );

      // If the mutation wasn't successful, we'll throw the errors
      if (!data.success) {
        throw new ValidationError(
          data.errors
            ? Errors.createFromAPI(data.errors)
            : 'An unknown error occured'
        );
      }
    },

    /**
     * Activate an account using a token
     *
     * @param activationToken The activation token
     */
    async activateAccount(activationToken: string) {
      const { mutate } = useActiveAccountMutationMutation({
        variables: {
          token: activationToken
        }
      });

      const mutateResponse = await mutate();
      const data = mutateResponse?.data?.verifyAccount;
      // Check we got the data we wanted
      if (!data)
        throw new ValidationError(
          Errors.createFromMessage('An unknown error occured')
        );

      // If the mutation wasn't successful, we'll throw the errors
      if (!data.success) {
        throw new ValidationError(
          data.errors
            ? Errors.createFromAPI(data.errors)
            : 'An unknown error occured'
        );
      }
    },

    /**
     * Register a new account
     *
     * @param firstName The user's first name, correctly capitalised
     * @param lastName The user's last name, correctly capitalised
     * @param email The user's email address
     * @param password The user's desired password
     * @param confirmedPassword The confirmation of the user's password
     */
    async register(
      firstName: string,
      lastName: string,
      email: string,
      password: string,
      confirmedPassword: string,
      turnstileToken: string
    ) {
      const { mutate } = useRegisterUserMutationMutation({
        variables: {
          firstName,
          lastName,
          email,
          password,
          confirmedPassword,
          turnstileToken
        }
      });

      const mutateResponse = await mutate();
      const data = mutateResponse?.data?.register;

      // Check we got the data we wanted
      if (!data)
        throw new ValidationError(
          Errors.createFromMessage('An unknown error occured')
        );

      // If the mutation wasn't successful, we'll throw the errors
      if (!data.success) {
        throw new ValidationError(
          data.errors
            ? Errors.createFromAPI(data.errors)
            : 'An unknown error occured'
        );
      }
    },

    /**
     * Resends the account verification email for an account
     *
     * @param email The user's email address
     * @param turnstileToken The Turnstile token for the user
     */
    async resendVerificationEmail(email: string, turnstileToken: string) {
      await doMutation(
        useResendActivationMutationMutation({
          variables: {
            email,
            turnstileToken
          }
        }),
        'resendActivationEmail'
      );
    },

    /**
     * Returns whether the user has requested to be remembered
     */
    isRemembering() {
      const runtimeConfig = useRuntimeConfig();
      return !!cookie.get(runtimeConfig.public.auth.rememberKey);
    },

    /**
     * Returns the refresh token, if given
     */
    getRefreshToken(): string | undefined {
      const runtimeConfig = useRuntimeConfig();
      return cookie.get(runtimeConfig.public.auth.refreshTokenKey);
    },

    /**
     * Returns if the current user has the specified permission
     *
     * @param permission The permission
     */
    hasPermission(permission: string) {
      if (!this.user || !this.user.permissions) return false;
      return this.user.permissions.includes(permission);
    },

    /**
     * Checks if the user has the specified permissions for a production
     * @param productionSlug The production slug
     * @param permissions The permissions
     * @returns Whether the user has the permissions for the production
     */
    async hasPermissionsForProduction(
      productionSlug: string,
      permissions: string[]
    ) {
      if (!this.user || !this.user.permissions) return false;
      // Query the permission from the production node
      const { result, error, loading } = useAdminProductionUserPermissionsQuery(
        { slug: productionSlug },
        { fetchPolicy: 'no-cache' }
      );

      // Wait for the query to finish loading
      while (loading.value) {
        await new Promise((resolve) => setTimeout(resolve, 10));
      }

      if (error.value) {
        console.error('Error fetching production permissions:', error.value);
        return false;
      }

      // If we don't have a production, raise a 404
      if (!result.value?.production) {
        throw createSafeError({
          statusCode: 404,
          message: 'This production does not exist'
        });
      } else {
        // Check the user has all the required permissions

        const productionPermissions =
          result.value?.production?.permissions || [];

        return permissions.every((permission) =>
          productionPermissions.includes(permission)
        );
      }
    },

    /**
     * Checks if the user has the specified permissions for a performance's production
     * @param performanceId The performance ID
     * @param permissions The permissions
     * @returns Whether the user has the permissions for the performance's production
     */
    async hasPermissionsForPerformanceProduction(
      performanceId: string,
      permissions: string[]
    ) {
      if (!this.user || !this.user.permissions) return false;
      // Query the permission from the performance's production node
      const { result, error, loading } =
        useAdminPerformanceProductionUserPermissionsQuery(
          { id: performanceId },
          { fetchPolicy: 'no-cache' }
        );

      // Wait for the query to finish loading
      while (loading.value) {
        await new Promise((resolve) => setTimeout(resolve, 10));
      }

      if (error.value) {
        console.error(
          'Error fetching performance production permissions:',
          error.value
        );
        return false;
      }

      // If we don't have a performance, raise a 404
      if (!result.value?.performance) {
        throw createSafeError({
          statusCode: 404,
          message: 'This performance does not exist'
        });
      } else if (!result.value?.performance.production) {
        throw createSafeError({
          statusCode: 404,
          message: 'This performance does not have a production'
        });
      } else {
        // Check the user has all the required permissions

        const productionPermissions =
          result.value?.performance?.production?.permissions || [];

        return permissions.every((permission) =>
          productionPermissions.includes(permission)
        );
      }
    }
  }
});

export default useAuthStore;
