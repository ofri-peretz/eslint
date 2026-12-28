// react-features/no-unguarded-mutation-in-updated-hook — true negative
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by react-features/no-unguarded-mutation-in-updated-hook
import { ref, onUpdated } from 'vue';
const renders = ref(0);
onUpdated(() => {
  if (renders.value < 3) renders.value++;
});
