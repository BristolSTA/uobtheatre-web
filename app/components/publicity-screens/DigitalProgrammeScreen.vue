<template>
  <div
    class="flex h-full w-full items-center justify-evenly gap-10 p-10 text-center"
  >
    <div class="flex flex-col items-center gap-8 w-1/2">
      <h2 class="text-rmd text-sta-gold">{{ production.name }}</h2>
      <h1 class="text-rxl font-bold">
        <font-awesome-icon icon="book-open" class="mr-4" />
        Digital Programme
      </h1>
      <p class="text-rmd">
        Scan the QR code with your phone camera to read the programme, cast list
        and more
      </p>
    </div>
    <div class="flex flex-col items-center gap-4 h-3/4">
      <div class="bg-white p-6 rounded-xl h-full aspect-square">
        <qrcode-vue
          ref="programme-qr"
          :value="production.digitalProgrammeLink"
          render-as="svg"
          level="M"
          :margin="0"
          background="white"
          foreground="black"
          class="h-full w-full qrcode-responsive-height"
        />
      </div>
      <p v-if="linkHost" ref="programme-host" class="text-rsm text-white/75">
        Opens {{ linkHost }}
      </p>
    </div>
  </div>
</template>

<script>
import QrcodeVue from 'qrcode.vue';

export default {
  components: { QrcodeVue },
  props: {
    performance: {
      type: Object,
      default: null
    },
    production: {
      required: true,
      type: Object
    }
  },
  computed: {
    linkHost() {
      try {
        return new URL(this.production.digitalProgrammeLink).host.replace(
          /^www\./,
          ''
        );
      } catch {
        return null;
      }
    }
  }
};
</script>
