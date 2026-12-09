// Whether analytics may record, from the browser's privacy signals.
// Pure: the caller reads the signals and passes them in.

// True only when neither signal is set. A signal counts only when it is
// exactly true, so a missing or unknown value never stops recording by
// accident, and never starts it either: the caller decides what "set"
// means for each browser property.
export function shouldRecord({ doNotTrack, globalPrivacyControl } = {}) {
  return !(doNotTrack === true || globalPrivacyControl === true);
}
