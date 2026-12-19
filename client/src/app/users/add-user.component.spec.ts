import { Location } from '@angular/common';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { AbstractControl, FormGroup } from '@angular/forms';
import { provideRouter, Router } from '@angular/router';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { of, throwError } from 'rxjs';
import { MockUserService } from '../../testing/user.service.mock';
import { AddUserComponent } from './add-user.component';
import { UserProfileComponent } from './user-profile.component';
import { UserService } from './user.service';
import { User } from './user';
import { provideHttpClient, withXhr } from '@angular/common/http';

// Angular Material has "component harnesses" that allow us to
// interact with the components in a way reads more like a user and
// less like a developer who can manually call the component's API.
// ----
// For example,
// rather than updating a username form field's value like the followwing
//
// (Signal forms) - `name.set('Chris Smith');`
// (Reactive forms) - `name.patchValue('Chris Smith');`
// (Model driven forms (ngModel)) - `name.set('Chris Smith');`
//
// We can use the harness to set the value like this:
// `await nameInput.setValue('Chris Smith');`
//
// The value will be set by simulating keypresses that correspond to the given value and automatically trigger events
// like key pressses or blur events, which handles events you have tied to the input in the template. For example,
// did you add a (click) binding to that input? The harness will trigger that, but directly calling a form API directly does not.
// Without a harness, you would also need to call more things only tests need to call, but harnesses handle that.
// And the larger picture: a user does not "patch a form's value". They set the value by typing into
// an input. `setValue()` of the input harness is still a bit of an abstract name, but it is consistently setting
// a value and not `patchValue` or `.update()` the value or other verbiage specific to one of Angular's three form APIs, and harnesses handle
// the events stuff without you needing to remember that.
//
// Your professor the whole time they read this was dying to say "now you are not exposing an implementation detail!
// The name field doesn't even need to be public to the template! 🤓☝️". They're actually based for
// saying this, but you won't appreciate that until you have maintained real code for awhile. Here's
// some more tangible reasons:
//
// ----
// You get typing and autocomplete for new methods that the harnesses have that normal
// tests do not have. Check out how you would open a select and pick an option WITHOUT harnesses.
//
//    BEFORE harnesses
//
//    const selectTrigger = fixture.debugElement.query(By.css('.mat-select-trigger'));
//    selectTrigger.triggerEventHandler('click', {});
//    fixture.detectChanges();
//    await fixture.whenStable();
//    const options = document.querySelectorAll('.mat-select-panel mat-option');
//    options[1].click(); // Click the second option, "Bug".
//    fixture.detectChanges();
//    await fixture.whenStable();
//
// - That `fixture.debugElement.query(By.css` and `document.querySelectorAll` have
//     no typing for their properties and methods at all. No clue that you need to call `triggerEventHandler('click', {})`.
// - That `.mat-select-trigger` CSS class is not intended by the library to be a part of the API.
//     That is how the library applies classes to its internal implementation, and are not meant for
//     users to rely on.Material could change it at any time. In fact, this has happened a few times and
//     has caused pain for people who didn't use better testing practices like harnesses. There are more ways
//     to have robust selectors for things in the template, but the harness API is what the Material team handmade
//     for people to have stability.
// - Needing `fixture.detectChanges()` and `await fixture.whenStable()` is pure test jank that is only needed for
//     tests that don't have convenience built into them like harnesses provide.
//
// AFTER with a harness:
//
//    const select = await loader.getHarness(MatSelectHarness);
//    await select.open();
//    const bugOption = await select.getOption({text: 'Bug'});
//    await bugOption.click();
//
// - Fully typed with available state and methods on the select and its options.
//     Getting via a harness and then drilling down with `text`. There are more predicates for the `with` than `text`, but
//     if you mistype or try to BS, the harness typing will be like "bro there is no 'textt', you meant 'text' or one of a few other options."
//     Whereas you get no help with what you can do to something accessed by querying by css or `querySelectorAll`.
//     And rather than having to guess to call `triggerEventHandler('click', {})`, you just get autocomplete to call `.open()`.
//     And do you remember the rivetting part of these comments where it said "The value will be set by simulating keypresses
//     that correspond to the given value". Here's a confession: that was ripped directly from hovering `setValue()` in the harness code below.
//     That's not plaigarism, that's just reading the helpful hover text you get when you hover the methods that the harnesses can autocomplete
//     for you. You don't get that with the `querySelectorAll` approach. No type info, no autocomplete, no jump to the source definition or the documentation.
// - None of that `fixture.detectChanges()` and `await fixture.whenStable()` jank. The harnesses abstract that stuff out, and when you `await` the promise from
//     awaiting the harness or an event you call on it, the test blocks until the harness has done its thing.
// - Were that example to include if the select or its options are disabled, the harness also has state like `isDisabled()`, where as without a harness, you
//     have even more untyped stuff to guess and need to query in the template.
/**
 *
 * @param fixture Your component's test fixture in Angular's testing framework. Used to get the harnesses for the component's template.
 * @returns The button to add the user, and the respective inputs and selects for the fields.
 *
 * @description You do not always need to make a method to hold these. But it was done for easy re-use between multiple test blocks, and
 * to isolate the yapping about harnesses and the example of setting them up into one spot.
 */
async function loadAddUserHarnesses(
  fixture: ComponentFixture<AddUserComponent>,
): Promise<{
  addUserButton: MatButtonHarness;
  nameInput: MatInputHarness;
  ageInput: MatInputHarness;
  companyInput: MatInputHarness;
  emailInput: MatInputHarness;
  roleSelect: MatSelectHarness;
}> {
  // A more normal `beforeEach` for harnesses without the re-usable function overhead:
  // beforeEach(() => {
  //   TestBed.configureTestingModule({});
  //   fixture = TestBed.createComponent(SelectHarnessExample);
  //   fixture.detectChanges();
  //   loader = TestbedHarnessEnvironment.loader(fixture);
  // });
  // it('do things', async () => {
  //   const selects = await loader.getAllHarnesses(MatSelectHarness);
  //   expect(selects.length).toBe(1);
  // });
  const loader = TestbedHarnessEnvironment.loader(fixture);
  const [
    addUserButton,
    nameInput,
    ageInput,
    companyInput,
    emailInput,
    roleSelect,
  ] = await Promise.all([
    // Again, you don't always need this `Promise.all` and fancy structuring.
    // Just the name of the game making this very re-usable.
    // Other test files are simpler individual instances.
    loader.getHarness(MatButtonHarness.with({ text: 'ADD USER' })),
    loader.getHarness(MatInputHarness.with({ label: 'Name' })),
    loader.getHarness(MatInputHarness.with({ label: 'Age' })),
    loader.getHarness(MatInputHarness.with({ label: 'Company' })),
    loader.getHarness(MatInputHarness.with({ label: 'Email' })),
    loader.getHarness(MatSelectHarness.with({ label: 'Role' })),
  ]);
  return {
    addUserButton,
    nameInput,
    ageInput,
    companyInput,
    emailInput,
    roleSelect,
  };
}

describe('AddUserComponent', () => {
  let addUserComponent: AddUserComponent;
  let addUserForm: FormGroup;
  let fixture: ComponentFixture<AddUserComponent>;
  let addUserButton: MatButtonHarness;
  let nameInput: MatInputHarness;
  let ageInput: MatInputHarness;
  let companyInput: MatInputHarness;
  let emailInput: MatInputHarness;
  let roleSelect: MatSelectHarness;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        { provide: UserService, useClass: MockUserService },
      ],
    });
  });

  beforeEach(async () => {
    fixture = TestBed.createComponent(AddUserComponent);
    addUserComponent = fixture.componentInstance;

    ({
      addUserButton,
      nameInput,
      ageInput,
      companyInput,
      emailInput,
      roleSelect,
    } = await loadAddUserHarnesses(fixture));
    addUserForm = addUserComponent.addUserForm;
    expect(addUserForm).toBeDefined();
    expect(addUserForm.controls).toBeDefined();
  });

  // Not terribly important; if the component doesn't create
  // successfully that will probably blow up a lot of things.
  // Including it, though, does give us confidence that our
  // our component definitions don't have errors that would
  // prevent them from being successfully constructed.
  it('should create the component and form', () => {
    expect(addUserComponent).toBeTruthy();
    expect(addUserForm).toBeTruthy();
  });

  // Confirms that an initial, empty form is *not* valid, so
  // people can't submit an empty form.
  it('form should be invalid when empty', async () => {
    expect(addUserForm.valid).toBeFalsy();
    expect(await addUserButton.isDisabled()).toBeTruthy();
  });

  describe('The name field', () => {
    let nameControl: AbstractControl;

    beforeEach(() => {
      nameControl = addUserComponent.addUserForm.controls.name;
    });

    it('should not allow empty names', async () => {
      await nameInput.setValue('');
      expect(nameControl.valid).toBeFalsy();
    });

    it('should be fine with "Chris Smith"', async () => {
      await nameInput.setValue('Chris Smith');
      expect(nameControl.valid).toBeTruthy();
    });

    it('should fail on single character names', async () => {
      await nameInput.setValue('x');
      expect(nameControl.valid).toBeFalsy();
      // Annoyingly, Angular uses lowercase 'l' here
      // when it's an upper case 'L' in `Validators.minLength(2)`.
      expect(nameControl.hasError('minlength')).toBeTruthy();
    });

    // In the real world, you'd want to be pretty careful about
    // setting upper limits on things like name lengths just
    // because there are people with really long names.
    it('should fail on really long names', async () => {
      await nameInput.setValue('x'.repeat(100));
      expect(nameControl.valid).toBeFalsy();
      // Annoyingly, Angular uses lowercase 'l' here
      // when it's an upper case 'L' in `Validators.maxLength(2)`.
      expect(nameControl.hasError('maxlength')).toBeTruthy();
    });

    it('should allow digits in the name', async () => {
      await nameInput.setValue('Bad2Th3B0ne');
      expect(nameControl.valid).toBeTruthy();
    });

    it('should fail if we provide an "existing" name', async () => {
      // We're assuming that "abc123" and "123abc" already
      // exist so we disallow them.
      await nameInput.setValue('abc123');
      expect(nameControl.valid).toBeFalsy();
      expect(nameControl.hasError('existingName')).toBeTruthy();

      await nameInput.setValue('123abc');
      expect(nameControl.valid).toBeFalsy();
      expect(nameControl.hasError('existingName')).toBeTruthy();
    });
  });

  describe('The age field', () => {
    let ageControl: AbstractControl;

    beforeEach(() => {
      ageControl = addUserComponent.addUserForm.controls.age;
    });

    it('should not allow empty ages', async () => {
      await ageInput.setValue('');
      expect(ageControl.valid).toBeFalsy();
    });

    it('should be fine with "27"', async () => {
      await ageInput.setValue('27');
      expect(ageControl.valid).toBeTruthy();
    });

    it('should fail on ages that are too low', async () => {
      await ageInput.setValue('14');
      expect(ageControl.valid).toBeFalsy();
      expect(ageControl.hasError('min')).toBeTruthy();
    });

    it('should fail on negative ages', async () => {
      await ageInput.setValue('-27');
      expect(ageControl.valid).toBeFalsy();
      expect(ageControl.hasError('min')).toBeTruthy();
    });

    // In the real world, you'd want to be pretty careful about
    // setting upper limits on things like ages.
    it('should fail on ages that are too high', async () => {
      await ageInput.setValue('201');
      expect(ageControl.valid).toBeFalsy();
      // I have no idea why I have to use a lower case 'l' here
      // when it's an upper case 'L' in `Validators.maxLength(2)`.
      // But I apparently do.
      expect(ageControl.hasError('max')).toBeTruthy();
    });

    it('should not allow an age to contain a decimal point', async () => {
      await ageInput.setValue('27.5');
      expect(ageControl.valid).toBeFalsy();
      expect(ageControl.hasError('pattern')).toBeTruthy();
    });
  });

  describe('The company field', () => {
    it('should allow empty values', async () => {
      const companyControl = addUserForm.controls.company;
      await companyInput.setValue('');
      expect(companyControl.valid).toBeTruthy();
    });
  });

  describe('The email field', () => {
    let emailControl: AbstractControl;

    beforeEach(() => {
      emailControl = addUserComponent.addUserForm.controls.email;
    });

    it('should not allow empty values', async () => {
      await emailInput.setValue('');
      expect(emailControl.valid).toBeFalsy();
      expect(emailControl.hasError('required')).toBeTruthy();
    });

    it('should accept legal emails', async () => {
      await emailInput.setValue('conniestewart@ohmnet.com');
      expect(emailControl.valid).toBeTruthy();
    });

    it('should fail without @', async () => {
      await emailInput.setValue('conniestewart');
      expect(emailControl.valid).toBeFalsy();
      expect(emailControl.hasError('email')).toBeTruthy();
    });
  });

  describe('The role field', () => {
    let roleControl: AbstractControl;

    beforeEach(() => {
      roleControl = addUserForm.controls.role;
    });

    it('should not allow empty values', () => {
      roleControl.setValue('');
      expect(roleControl.valid).toBeFalsy();
      expect(roleControl.hasError('required')).toBeTruthy();
    });

    it('should allow "admin"', async () => {
      await roleSelect.clickOptions({ text: 'Admin' });
      expect(roleControl.valid).toBeTruthy();
    });

    it('should allow "editor"', async () => {
      await roleSelect.clickOptions({ text: 'Editor' });
      expect(roleControl.valid).toBeTruthy();
    });

    it('should allow "viewer"', async () => {
      await roleSelect.clickOptions({ text: 'Viewer' });
      expect(roleControl.valid).toBeTruthy();
    });

    it('should not allow "Supreme Overlord"', () => {
      roleControl.setValue('Supreme Overlord');
      expect(roleControl.valid).toBeFalsy();
    });
  });

  describe('getErrorMessage()', () => {
    it('should return the correct error message', () => {
      // The type statement is needed to ensure that `controlName` isn't just any
      // random string, but rather one of the keys of the `addUserValidationMessages`
      // map in the component.
      let controlName: keyof typeof addUserComponent.addUserValidationMessages =
        'name';
      addUserComponent.addUserForm.controls[controlName].setErrors({
        required: true,
      });
      expect(addUserComponent.getErrorMessage(controlName)).toEqual(
        'Name is required',
      );

      // We don't need the type statement here because we're not using the
      // same (previously typed) variable. We could use a `let` and the type statement
      // if we wanted to create a new variable, though.
      controlName = 'email';
      addUserComponent.addUserForm.controls[controlName].setErrors({
        required: true,
      });
      expect(addUserComponent.getErrorMessage(controlName)).toEqual(
        'Email is required',
      );

      controlName = 'email';
      addUserComponent.addUserForm.controls[controlName].setErrors({
        email: true,
      });
      expect(addUserComponent.getErrorMessage(controlName)).toEqual(
        'Email must be formatted properly',
      );
    });

    it('should return "Unknown error" if no error message is found', () => {
      // The type statement is needed to ensure that `controlName` isn't just any
      // random string, but rather one of the keys of the `addUserValidationMessages`
      // map in the component.
      const controlName: keyof typeof addUserComponent.addUserValidationMessages =
        'name';
      addUserComponent.addUserForm.controls[controlName].setErrors({
        unknown: true,
      });
      expect(addUserComponent.getErrorMessage(controlName)).toEqual(
        'Unknown error',
      );
    });
  });
});

// A lot of these tests mock the service using an approach like this doc example
// https://angular.dev/guide/testing/components-scenarios#more-async-tests
// The same way that the following allows the mock to be used:
//
// TestBed.configureTestingModule({
//   providers: [{provide: TwainQuotes, useClass: MockTwainQuotes}], // A (more-async-tests) - provide + use class of the mock
// });
// const twainQuotes = TestBed.inject(TwainQuotes) as MockTwainQuotes; // B (more-async-tests) - inject the service as the mock
//
// Is how these tests work with the mock then being injected in

describe('AddUserComponent#submitForm()', () => {
  let component: AddUserComponent;
  let fixture: ComponentFixture<AddUserComponent>;
  let userService: UserService;
  let location: Location;
  let addUserButton: MatButtonHarness;
  let nameInput: MatInputHarness;
  let ageInput: MatInputHarness;
  let companyInput: MatInputHarness;
  let emailInput: MatInputHarness;
  let roleSelect: MatSelectHarness;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AddUserComponent, MatSnackBarModule],
      providers: [
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        { provide: UserService, useClass: MockUserService }, // A (more-async-tests) - provide + use class of the mock
        provideRouter([{ path: 'users/1', component: UserProfileComponent }]),
      ],
    });
  });

  beforeEach(async () => {
    fixture = TestBed.createComponent(AddUserComponent);
    component = fixture.componentInstance;
    userService = TestBed.inject(UserService); // B (more-async-tests) - inject the service as the mock
    location = TestBed.inject(Location);
    // We need to inject the router and the HttpTestingController, but
    // never need to use them. So, we can just inject them into the TestBed
    // and ignore the returned values.
    TestBed.inject(Router);
    TestBed.inject(HttpTestingController);

    ({
      addUserButton,
      nameInput,
      ageInput,
      companyInput,
      emailInput,
      roleSelect,
    } = await loadAddUserHarnesses(fixture));
  });

  beforeEach(async () => {
    // Set up the form with valid values.
    // We don't actually have to do this, but it does mean that when we
    // check that `submitForm()` is called with the right arguments below,
    // we have some reason to believe that that wasn't passing "by accident".
    await nameInput.setValue('Chris Smith');
    await ageInput.setValue('27');
    await companyInput.setValue('Ohmnet');
    await emailInput.setValue('this@that.com');
    await roleSelect.clickOptions({ text: 'Admin' });
  });

  it('should call addUser() and handle success response', async () => {
    // "Spy" on the `.addUser()` method in the user service. Here we basically
    // intercept any calls to that method and return a canned response ('1').
    // This means we don't have to worry about the details of the `.addUser()`,
    // or actually have a server running to receive the HTTP request that
    // `.addUser()` would typically generate. Note also that the particular values
    // we set up in our form (e.g., 'Chris Smith') are actually ignored
    // thanks to our `spyOn()` call.
    const addUserSpy = spyOn(userService, 'addUser').and.returnValue(of('1'));
    await addUserButton.click();
    // Check that `.addUser()` was called with the form's values which we set
    // up above.
    expect(addUserSpy).toHaveBeenCalledWith(
      component.addUserForm.value as Partial<User>,
    );
    await fixture.whenStable();
    // Now we can check that the router actually navigated to the right place.
    expect(location.path()).toBe('/users/1');
  });

  it('should call addUser() and handle error response', async () => {
    // Save the original path so we can check that it doesn't change.
    const path = location.path();
    // A canned error response to be returned by the spy.
    const errorResponse = { status: 500, message: 'Server error' };
    // "Spy" on the `.addUser()` method in the user service. Here we basically
    // intercept any calls to that method and return the error response
    // defined above.
    const addUserSpy = spyOn(userService, 'addUser').and.returnValue(
      throwError(() => errorResponse),
    );
    await addUserButton.click();
    // Check that `.addUser()` was called with the form's values which we set
    // up above.
    expect(addUserSpy).toHaveBeenCalledWith(
      component.addUserForm.value as Partial<User>,
    );
    // Confirm that we're still at the same path.
    expect(location.path()).toBe(path);
  });

  it('should call addUser() and handle error response for illegal user', async () => {
    // Save the original path so we can check that it doesn't change.
    const path = location.path();
    // A canned error response to be returned by the spy.
    const errorResponse = { status: 400, message: 'Illegal user error' };
    // "Spy" on the `.addUser()` method in the user service. Here we basically
    // intercept any calls to that method and return the error response
    // defined above.
    const addUserSpy = spyOn(userService, 'addUser').and.returnValue(
      throwError(() => errorResponse),
    );
    await addUserButton.click();
    // Check that `.addUser()` was called with the form's values which we set
    // up above.
    expect(addUserSpy).toHaveBeenCalledWith(
      component.addUserForm.value as Partial<User>,
    );
    // Confirm that we're still at the same path.
    expect(location.path()).toBe(path);
  });

  it('should call addUser() and handle unexpected error response if it arises', async () => {
    // Save the original path so we can check that it doesn't change.
    const path = location.path();
    // A canned error response to be returned by the spy.
    const errorResponse = { status: 404, message: 'Not found' };
    // "Spy" on the `.addUser()` method in the user service. Here we basically
    // intercept any calls to that method and return the error response
    // defined above.
    const addUserSpy = spyOn(userService, 'addUser').and.returnValue(
      throwError(() => errorResponse),
    );
    await addUserButton.click();
    // Check that `.addUser()` was called with the form's values which we set
    // up above.
    expect(addUserSpy).toHaveBeenCalledWith(
      component.addUserForm.value as Partial<User>,
    );
    // Confirm that we're still at the same path.
    expect(location.path()).toBe(path);
  });
});
