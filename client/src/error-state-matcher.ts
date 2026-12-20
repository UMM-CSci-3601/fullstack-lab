import { ErrorStateMatcher } from '@angular/material/core';
import { Field } from '@angular/forms/signals';

/** Error when invalid control is dirty, touched, or submitted. */
export class ShowOnDirtyErrorStateMatcher implements ErrorStateMatcher {
  // This is for legacy forms (reactive forms or template/model driven forms)
  // But they are not in the project, so this is just no-op
  isErrorState() {
    return false;
  }
  isSignalErrorState(field: Field<unknown> | null): boolean {
    const isSubmitting = (field && field().submitting()) ?? false;
    return !!(
      field &&
      field().invalid() &&
      (field().dirty() || field().touched() || isSubmitting)
    );
  }
}
