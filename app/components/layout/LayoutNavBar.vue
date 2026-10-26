<template>
  <div class="antialiased bg-sta-gray-dark">
    <div
      class="flex flex-col mx-auto max-w-(--breakpoint-xl) md:flex-row md:items-center md:justify-between lg:container"
    >
      <div class="flex flex-row items-center justify-between p-4 text-white">
        <UApp>
          <UTooltip
            :text="randomTooltipPhrase"
            :delay-duration="0"
            placement="bottom"
            arrow
            :reference="reference"
            :content="{
              side: 'top',
              sideOffset: 16,
              updatePositionStrategy: 'always'
            }"
          >
            <NuxtLink
              class="px-4 text-3xl tracking-tight uppercase sm:text-4xl sm:font-semibold transflag"
              to="/"
              @pointerenter="open = true"
              @pointerleave="open = false"
              @pointermove="
                (ev) => {
                  anchor.x = ev.clientX;
                  anchor.y = ev.clientY;
                }
              "
            >
              {{ appConfig.name }}
            </NuxtLink>
          </UTooltip>
        </UApp>
        <button
          role="toggle"
          class="focus:shadow-outline rounded-lg focus:outline-hidden md:hidden"
          @click="open = !open"
          @keypress="open = !open"
        >
          <svg fill="currentColor" viewBox="0 0 20 20" class="w-6 h-6">
            <path
              v-show="!open"
              fill-rule="evenodd"
              d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM9 15a1 1 0 011-1h6a1 1 0 110 2h-6a1 1 0 01-1-1z"
              clip-rule="evenodd"
            />
            <path
              v-show="open"
              fill-rule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clip-rule="evenodd"
            />
          </svg>
        </button>
      </div>
      <nav
        :class="{ flex: open, hidden: !open }"
        class="flex-col grow p-4 pt-0 space-y-2 md:flex md:flex-row md:items-center md:justify-end md:pb-0 md:space-y-0"
      >
        <NuxtLink
          v-for="(item, index) in navItems"
          :key="index"
          :to="item[0]"
          class="block px-4 hover:text-sta-orange-dark text-white font-semibold tracking-wide uppercase"
        >
          {{ item[1] }}
        </NuxtLink>
        <dropdown-nav-item v-if="authStore.user" ref="userDropdownComponent">
          <span class="capitalize pr-1">
            Hi, <SensitiveText>{{ authStore.user.firstName }}</SensitiveText>
          </span>
          <span role="img">👋</span>
          <template #content>
            <div class="grid gap-4 grid-cols-1 md:grid-cols-2 text-gray-900">
              <dropdown-item
                v-if="authStore.hasPermission('admin_open')"
                title="Admin"
                subtitle="Control productions and other tools"
                icon="user-shield"
                route="/administration"
                @click="closeUserMenu"
              />
              <dropdown-item
                v-if="authStore.hasPermission('boxoffice_open')"
                title="Box Office"
                subtitle="Check in and sell tickets"
                icon="ticket"
                route="/box-office"
                @click="closeUserMenu"
              />
              <dropdown-item
                title="Your Account"
                subtitle="Edit your details"
                icon="user-pen"
                route="/user"
                @click="closeUserMenu"
              />
              <dropdown-item
                title="Your Bookings"
                subtitle="View bookings and tickets"
                icon="theater-masks"
                :route="{ path: '/user', hash: '#myBookings' }"
                @click="closeUserMenu"
              />
            </div>
            <div class="flex md:justify-end">
              <clickable-link
                class="auth-button btn btn-orange mt-4 rounded-md"
                @click="onLogout"
              >
                Log Out
              </clickable-link>
            </div>
          </template>
        </dropdown-nav-item>
        <dropdown-nav-item v-else>
          Hello. Sign in
          <template #content>
            <div class="grid gap-4 grid-cols-1 md:grid-cols-2">
              <dropdown-item
                title="Login"
                subtitle="With an exisiting account"
                icon="fa-right-to-bracket"
                route="/login"
                @click="closeUserMenu"
              />
              <dropdown-item
                title="Register"
                subtitle="Create a new account"
                icon="fa-solid fa-user-pen"
                route="/signup"
                @click="closeUserMenu"
              />
            </div>
          </template>
        </dropdown-nav-item>
      </nav>
    </div>
  </div>
</template>

<script setup>
import SensitiveText from '../ui/SensitiveText.vue';
import DropdownItem from './DropdownItem.vue';
import DropdownNavItem from './DropdownNavItem.vue';
import ClickableLink from '@/components/ui/ClickableLink.vue';
import useAuthStore from '~/stores/auth.ts';

const userDropdownComponent = ref(null);
const authStore = useAuthStore();
const appConfig = useAppConfig();
const navItems = [
  [{ path: '/productions' }, "What's On"],
  [{ path: '/societies' }, 'Societies']
];
const open = ref(false);

const route = useRoute();
watch(route, () => {
  open.value = false;
});

function onLogout() {
  authStore.logout();
}

function closeUserMenu() {
  if (userDropdownComponent.value) {
    userDropdownComponent.value.hideMenu();
  }
}

// Randomly chose from a list of phrases for the tooltip
const tooltipPhrases = [
  'Trans Rights are Human Rights',
  'Protect Trans Kids',
  'Protect the Dolls',
  'Trans Rights, Now and Always',
  'With Love To All Our Trans Siblings',
  'One Day We Will Win',
  'Trans Joy is Revolutionary',
  'You Belong Here',
  'Trans Lives Matter',
  'Support Trans Artists',
  'Trans Visibility Saves Lives',
  'Trans People Are Loved',
  'Trans Futures Are Bright',
  'Trans Liberation For All',
  'Trans Pride Every Day'
];

const randomTooltipPhrase = computed(() => {
  const randomIndex = Math.floor(Math.random() * tooltipPhrases.length);
  return tooltipPhrases[randomIndex];
});

const anchor = ref({ x: 0, y: 0 });

const reference = computed(() => ({
  getBoundingClientRect: () => ({
    width: 0,
    height: 0,
    left: anchor.value.x,
    right: anchor.value.x,
    top: anchor.value.y,
    bottom: anchor.value.y,
    ...anchor.value
  })
}));
</script>

<style scoped>
@reference '@/assets/css/main.css';
nav > a.router-link-exact-active {
  @apply text-sta-orange;
}
.auth-button {
  @apply inline-block;
}
.transflag {
  background: linear-gradient(
    #00d2ff 30%,
    #ffa6b9 0 43%,
    white 0 57%,
    #ffa6b9 0 70%,
    #00d2ff 0
  );
  @apply bg-clip-text;
  @apply text-transparent;
}
</style>
