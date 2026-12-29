// import-next/prefer-native-lodash-alternative — true positive
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by import-next/prefer-native-lodash-alternative
import _ from 'lodash';
export const doubled = _.map([1, 2, 3], (n) => n * 2);
