import { ErrorStateMatcher } from '@angular/material/core';
import { Field } from '@angular/forms/signals';

/**
 * @description Error when invalid control is dirty, touched, or submitted.
 * Can be set per form field or the whole app if applied in `main.ts`
 * @link https://material.angular.dev/components/select/overview#changing-when-error-messages-are-shown
 */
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
