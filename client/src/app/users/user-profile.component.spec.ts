import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { throwError } from 'rxjs';
import { MockUserService } from '../../testing/user.service.mock';
import { User } from './user';
import { UserProfileComponent } from './user-profile.component';
import { UserService } from './user.service';

describe('UserProfileComponent', () => {
  let harness: RouterTestingHarness;
  let userService: UserService;
  const chrisId = 'chris_id';

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [UserProfileComponent],
      providers: [
        { provide: UserService, useClass: MockUserService },
        provideRouter([{ path: 'users/:id', component: UserProfileComponent }]),
      ],
    });

    /**
     * NEVER mock/stub routing. Use thee `RouterTestingHarness`. Similar benefits to Material testing harnesses.
     * @link https://angular.dev/guide/routing/testing#best-practices-for-router-testing
     * "Prefer real implementations when possible for more realistic tests. If real implementations
     * aren't feasible (e.g., external APIs), use fakes that approximate the real behavior.
     * Use mocks or stubs only as a last resort, as they can make tests brittle and less reliable."
     */
    harness = await RouterTestingHarness.create();
    userService = TestBed.inject(UserService);
  });

  it('should create the component', async () => {
    // Docs: "Router navigation is asynchronous. Use async/await to properly handle timing in your tests."
    const component = await harness.navigateByUrl(
      `/users/${chrisId}`,
      UserProfileComponent,
    );

    expect(component).toBeTruthy();
  });

  it('should navigate to a specific user profile', async () => {
    const expectedUser: User = MockUserService.testUsers[0];
    const component = await harness.navigateByUrl(
      `/users/${expectedUser._id}`,
      UserProfileComponent,
    );

    expect(component.user.value()).toEqual(expectedUser);
  });

  it('should navigate to the correct user when the id parameter changes', async () => {
    const component = await harness.navigateByUrl(
      `/users/${MockUserService.testUsers[0]._id}`,
      UserProfileComponent,
    );
    expect(component.user.value()).toEqual(MockUserService.testUsers[0]);

    await harness.navigateByUrl(
      `/users/${MockUserService.testUsers[1]._id}`,
      UserProfileComponent,
    );

    expect(component.user.value()).toEqual(MockUserService.testUsers[1]);
  });

  it('should have `null` for the user for a bad ID', async () => {
    const component = await harness.navigateByUrl(
      '/users/badID',
      UserProfileComponent,
    );

    expect(component.user.value()).toBeNull();
  });

  it('should set error data on observable error', async () => {
    const mockError = new HttpErrorResponse({
      error: { title: 'Error Title' },
      status: 500,
      statusText: 'Test Error',
    });
    const getUserSpy = spyOn(userService, 'getUserById').and.returnValue(
      throwError(() => mockError),
    );

    const component = await harness.navigateByUrl(
      `/users/${chrisId}`,
      UserProfileComponent,
    );

    expect(component.error()).toEqual({
      help: 'There was a problem loading the user – try again.',
      httpResponse: mockError.message,
      message: mockError.error.title,
    });
    expect(getUserSpy).toHaveBeenCalledWith(chrisId);
  });
});
