import { ErrorStateMatcher } from '@angular/material/core';
import { Field } from '@angular/forms/signals';

/**
 * @description Error when invalid control is dirty, touched, or submitted.
 * Can be set per form field or the whole app if applied in `main.ts`
 * @link https://material.angular.dev/components/select/overview#changing-when-error-messages-are-shown
 */
export class ShowOnDirtyErrorStateMatcher implements ErrorStateMatcher {
  // `isErrorState` is for legacy forms (reactive forms or template/model driven forms).
  // For backwards compatability, this field is always required in the `ErrorStateMatcher`
  // class, so `isErrorState` still needs to be specified as a no-op even if you do not
  // use legacy forms in the project.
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
