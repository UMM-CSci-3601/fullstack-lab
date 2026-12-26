import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FieldTree } from '@angular/forms/signals';
import { AddUserFormModel, createAddUserForm } from './add-user.form.service';
import { UserRole } from './user';

// https://angular.dev/guide/forms/signals/testing
describe('Add user form schemas', () => {
  let userModel: WritableSignal<AddUserFormModel>;
  let userForm: FieldTree<AddUserFormModel, string | number, 'writable'>;

  beforeEach(() => {
    userModel = signal<AddUserFormModel>({
      name: '',
      age: null,
      company: '',
      email: '',
      role: 'viewer',
    });

    // "Both patterns produce the same kind of form.
    // Passing `{injector}` is often the clearest choice when the test creates the form directly.
    // `TestBed.runInInjectionContext()` is useful when the code under test calls `form()`
    // internally and you need to supply the surrounding injection context."
    // https://angular.dev/guide/forms/signals/testing#testing-form-logic-in-isolation
    // Note: generally avoid `runInInjectionContext` as there is often a way for the context to
    // be handled in a more natural way. But we went with this instead of having to add in
    // an `injector` argument in our form function.
    TestBed.runInInjectionContext(() => {
      userForm = createAddUserForm(userModel);
    });
  });

  // Confirms that an initial, empty form is *not* valid, so
  // people can't submit an empty form.
  it('form should be invalid when empty', () => {
    expect(userForm().valid()).toBeFalsy();
  });

  describe('The name field', () => {
    it('should not allow empty names', () => {
      userModel.update((model) => ({ ...model, name: '' }));
      expect(userForm.name().valid()).toBeFalsy();
    });

    it('should be fine with "Chris Smith"', () => {
      userModel.update((model) => ({ ...model, name: 'Chris Smith' }));
      expect(userForm.name().valid()).toBeTruthy();
    });

    it('should fail on single character names', () => {
      userModel.update((model) => ({ ...model, name: 'x' }));
      expect(userForm.name().valid()).toBeFalsy();
      // Annoyingly, Angular uses lowercase 'l' here
      // when it's an upper case 'L' in `Validators.minLength(2)`.
      expect(userForm.name().getError('minLength')).toBeTruthy();
    });

    // In the real world, you'd want to be pretty careful about
    // setting upper limits on things like name lengths just
    // because there are people with really long names.
    it('should fail on really long names', () => {
      userModel.update((model) => ({ ...model, name: 'x'.repeat(51) }));
      expect(userForm.name().valid()).toBeFalsy();
      expect(userForm.name().valid()).toBeFalsy();
      // Annoyingly, Angular uses lowercase 'l' here
      // when it's an upper case 'L' in `Validators.maxLength(2)`.
      expect(userForm.name().getError('maxLength')).toBeTruthy();
    });

    it('should allow digits in the name', () => {
      userModel.update((model) => ({ ...model, name: 'Bad2Th3B0ne' }));
      expect(userForm.name().valid()).toBeTruthy();
    });

    it('should fail if we provide an "existing" name', () => {
      // We're assuming that "abc123" and "123abc" already
      // exist so we disallow them.
      userModel.update((model) => ({ ...model, name: 'abc123' }));
      expect(userForm.name().valid()).toBeFalsy();
      expect(userForm.name().getError('existingName')).toBeTruthy();

      userModel.update((model) => ({ ...model, name: '123abc' }));
      expect(userForm.name().valid()).toBeFalsy();
      expect(userForm.name().getError('existingName')).toBeTruthy();
    });
  });

  describe('The age field', () => {
    it('should not allow empty ages', () => {
      userModel.update((model) => ({ ...model, age: null }));
      expect(userForm.age().valid()).toBeFalsy();
    });

    it('should be fine with "27"', () => {
      userModel.update((model) => ({ ...model, age: 27 }));
      expect(userForm.age().valid()).toBeTruthy();
    });

    it('should fail on ages that are too low', () => {
      userModel.update((model) => ({ ...model, age: 14 }));
      expect(userForm.age().valid()).toBeFalsy();
      expect(userForm.age().getError('min')).toBeTruthy();
    });

    it('should fail on negative ages', () => {
      userModel.update((model) => ({ ...model, age: -27 }));
      expect(userForm.age().valid()).toBeFalsy();
      expect(userForm.age().getError('min')).toBeTruthy();
    });

    it('should fail on non integer ages', () => {
      userModel.update((model) => ({ ...model, age: 1.5 }));
      expect(userForm.age().valid()).toBeFalsy();
      expect(userForm.age().getError('wholeNumber')).toBeTruthy();
    });

    // In the real world, you'd want to be pretty careful about
    // setting upper limits on things like ages.
    it('should fail on ages that are too high', () => {
      userModel.update((model) => ({ ...model, age: 201 }));
      expect(userForm.age().valid()).toBeFalsy();
      // I have no idea why I have to use a lower case 'l' here
      // when it's an upper case 'L' in `Validators.maxLength(2)`.
      // But I apparently do.
      expect(userForm.age().getError('max')).toBeTruthy();
    });
  });

  describe('The company field', () => {
    it('should allow empty values', () => {
      userModel.update((model) => ({
        ...model,
        company: '',
      }));
      expect(userForm.company().valid()).toBeTruthy();
    });
  });

  describe('The email field', () => {
    it('should not allow empty values', () => {
      userModel.update((model) => ({ ...model, email: '' }));
      expect(userForm.email().valid()).toBeFalsy();
      expect(userForm.email().getError('required')).toBeTruthy();
    });

    it('should accept legal emails', () => {
      userModel.update((model) => ({
        ...model,
        email: 'conniestewart@ohmnet.com',
      }));
      expect(userForm.email().valid()).toBeTruthy();
    });

    it('should fail without @', () => {
      userModel.update((model) => ({ ...model, email: 'conniestewart' }));
      expect(userForm.email().valid()).toBeFalsy();
      expect(userForm.email().getError('email')).toBeTruthy();
    });
  });

  describe('The role field', () => {
    it('should not allow empty values', () => {
      // `as` is fine here because we validate that anything else is invalid
      userModel.update((model) => ({
        ...model,
        role: '' as UserRole,
      }));
      expect(userForm.role().valid()).toBeFalsy();
      expect(userForm.role().getError('required')).toBeTruthy();
    });

    it('should allow "admin"', () => {
      userModel.update((model) => ({ ...model, role: 'admin' }));
      expect(userForm.role().valid()).toBeTruthy();
    });

    it('should allow "editor"', () => {
      userModel.update((model) => ({ ...model, role: 'editor' }));
      expect(userForm.role().valid()).toBeTruthy();
    });

    it('should allow "viewer"', () => {
      userModel.update((model) => ({ ...model, role: 'viewer' }));
      expect(userForm.role().valid()).toBeTruthy();
    });

    it('should not allow "Supreme Overlord"', () => {
      // This `as` is valid because we can expect the form would not validate this if it were open to be whatever
      userModel.update((model) => ({
        ...model,
        role: 'Supreme Overlord' as UserRole,
      }));
      expect(userForm.role().valid()).toBeFalsy();
    });
  });
});
