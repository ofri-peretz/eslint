// react-features/no-unguarded-mutation-in-updated-hook — true positive
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by react-features/no-unguarded-mutation-in-updated-hook
import { ref, onUpdated } from 'vue';
const renders = ref(0);
onUpdated(() => {
  renders.value++;
});
