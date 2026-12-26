import { HttpErrorResponse } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { MatFormFieldHarness } from '@angular/material/form-field/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { submit } from '@angular/forms/signals';
import { of, throwError } from 'rxjs';
import { MockUserService } from '../../testing/user.service.mock';
import { AddUserComponent } from './add-user.component';
import { AddUserFormService } from './add-user.form.service';
import { UserProfileComponent } from './user-profile.component';
import { UserService } from './user.service';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { HarnessLoader } from '@angular/cdk/testing';
import { User } from './user';

describe('Add user form submission', () => {
  let addUserFormService: AddUserFormService;
  let userService: UserService;
  let router: Router;
  let harness: RouterTestingHarness;
  let loader: HarnessLoader;
  let snackBar: MatSnackBar;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AddUserComponent, MatSnackBarModule],
      providers: [
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        { provide: UserService, useClass: MockUserService }, // A (more-async-tests) - provide + use class of the mock
        provideRouter([
          { path: 'add-user', component: AddUserComponent },
          { path: 'users/1', component: UserProfileComponent },
        ]),
      ],
    });
  });

  beforeEach(async () => {
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/add-user', AddUserComponent);
    addUserFormService = TestBed.inject(AddUserFormService);
    userService = TestBed.inject(UserService); // B (more-async-tests) - inject the service as the mock
    router = TestBed.inject(Router);
    snackBar = TestBed.inject(MatSnackBar);
    TestBed.inject(HttpTestingController);
    loader = TestbedHarnessEnvironment.loader(harness.fixture);
  });

  beforeEach(async () => {
    // See `add-user-material-harnesses.md` for details on how/why to use Material harnesses for tests
    const nameField = await loader.getHarness(
      MatInputHarness.with({ label: 'Name' }),
    );
    await nameField.setValue('Chris Smith');
    const ageField = await loader.getHarness(
      MatInputHarness.with({ label: 'Age' }),
    );
    await ageField.setValue('27');
    const companyField = await loader.getHarness(
      MatInputHarness.with({ label: 'Company' }),
    );
    await companyField.setValue('Ohmnet');
    const emailField = await loader.getHarness(
      MatInputHarness.with({ label: 'Email' }),
    );
    await emailField.setValue('this@that.com');
    const roleField = await loader.getHarness(
      MatSelectHarness.with({ label: 'Role' }),
    );
    await roleField.clickOptions({ text: 'Admin' });
  });

  it('should show validation errors for age', async () => {
    const ageField = await loader.getHarness(
      MatInputHarness.with({ label: 'Age' }),
    );
    const formField = await loader.getHarness(
      MatFormFieldHarness.with({ floatingLabelText: 'Age' }),
    );

    await ageField.setValue('');

    expect(await formField.getTextErrors()).toContain('Age is required');

    await ageField.setValue('1.1');

    expect(await formField.getTextErrors()).toContain(
      'Age must be a whole number',
    );
    expect(await formField.getTextErrors()).toContain(
      'Age must be at least 15',
    );

    await ageField.setValue('201');

    expect(await formField.getTextErrors()).toContain(
      'Age may not be greater than 200',
    );
  });

  // The form's submission action navigates asynchronously after a successful save.
  it('should call addUser() and handle success response', async () => {
    // "Spy" on the `.addUser()` method in the user service. Here we basically
    // intercept any calls to that method and return a canned response ('1').
    // This means we don't have to worry about the details of the `.addUser()`,
    // or actually have a server running to receive the HTTP request that
    // `.addUser()` would typically generate. Note also that the particular values
    // we set up in our form (e.g., 'Chris Smith') are actually ignored
    // thanks to our `spyOn()` call.
    const addUserSpy = spyOn(userService, 'addUser').and.returnValue(of('1'));
    await submit(addUserFormService.addUserForm);
    // Check that `.addUser()` was called with the form's values which we set
    // up above.
    expect(addUserSpy).toHaveBeenCalledWith(
      addUserFormService.addUserForm().value() as Partial<User>,
    );
    await harness.fixture.whenStable();
    expect(router.url).toBe('/users/1');
  });

  it('should not navigate or show success feedback when the service returns no user ID', async () => {
    const addUserSpy = spyOn(userService, 'addUser').and.returnValue(of(''));
    const snackBarSpy = spyOn(snackBar, 'open');

    await submit(addUserFormService.addUserForm);

    expect(addUserSpy).toHaveBeenCalled();
    expect(snackBarSpy).not.toHaveBeenCalled();
    expect(router.url).toBe('/add-user');
  });

  it('should call addUser() and handle error response', async () => {
    const errorResponse = new HttpErrorResponse({
      status: 500,
      statusText: 'Server Error',
      error: 'Server error',
    });
    const addUserSpy = spyOn(userService, 'addUser').and.returnValue(
      throwError(() => errorResponse),
    );
    const snackBarSpy = spyOn(snackBar, 'open');

    await submit(addUserFormService.addUserForm);

    expect(addUserSpy).toHaveBeenCalledWith(
      addUserFormService.addUserForm().value() as Partial<User>,
    );
    expect(snackBarSpy).toHaveBeenCalledWith(
      jasmine.stringMatching(/^The server failed to process your request/),
      'Ok',
      { duration: 5000 },
    );
    expect(router.url).toBe('/add-user');
  });

  it('should call addUser() and handle error response for illegal user', async () => {
    const errorResponse = new HttpErrorResponse({
      status: 400,
      statusText: 'Bad Request',
      error: 'Illegal user error',
    });
    const addUserSpy = spyOn(userService, 'addUser').and.returnValue(
      throwError(() => errorResponse),
    );
    const snackBarSpy = spyOn(snackBar, 'open');

    await submit(addUserFormService.addUserForm);

    expect(addUserSpy).toHaveBeenCalledWith(
      addUserFormService.addUserForm().value() as Partial<User>,
    );
    expect(snackBarSpy).toHaveBeenCalledWith(
      jasmine.stringMatching(/^Tried to add an illegal new user/),
      'Ok',
      { duration: 5000 },
    );
    expect(router.url).toBe('/add-user');
  });

  it('should call addUser() and handle unexpected error response if it arises', async () => {
    const errorResponse = new HttpErrorResponse({
      status: 404,
      statusText: 'Not Found',
      error: 'Not found',
    });
    const addUserSpy = spyOn(userService, 'addUser').and.returnValue(
      throwError(() => errorResponse),
    );
    const snackBarSpy = spyOn(snackBar, 'open');

    await submit(addUserFormService.addUserForm);

    expect(addUserSpy).toHaveBeenCalledWith(
      addUserFormService.addUserForm().value() as Partial<User>,
    );
    expect(snackBarSpy).toHaveBeenCalledWith(
      jasmine.stringMatching(/^An unexpected error occurred/),
      'Ok',
      { duration: 5000 },
    );
    expect(router.url).toBe('/add-user');
  });
});
