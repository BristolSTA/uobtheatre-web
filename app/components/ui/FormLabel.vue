<template>
  <div>
    <label>
      <span :class="[labelClass, { underline: underline }]"><slot /></span>
      <required-star v-if="required" />
      <p v-if="$slots.helper" class="text-gray-300 text-sm pb-2">
        <font-awesome-icon icon="info-circle" /> <slot name="helper" />
      </p>
    </label>
    <slot name="control" />
    <p v-if="$slots.helperAfter" class="text-gray-300 text-sm">
      <font-awesome-icon icon="info-circle" /> <slot name="helperAfter" />
    </p>
    <div><error-helper v-if="name" :errors="errors" :field-name="name" /></div>
  </div>
</template>

<script>
import ErrorHelper from './ErrorHelper.vue';
import RequiredStar from './Form/RequiredStar.vue';
import Errors from '~/utils/classes/Errors.ts';
export default {
  components: { ErrorHelper, RequiredStar },
  props: {
    errors: {
      type: Errors,
      default: null
    },
    name: {
      default: null,
      type: String
    },
    labelClass: {
      default: 'text-white text-xs font-semibold',
      type: [String, Array, Object]
    },
    underline: {
      default: true,
      type: Boolean
    },
    required: {
      default: false,
      type: Boolean
    }
  }
};
</script>
