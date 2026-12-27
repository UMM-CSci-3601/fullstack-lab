import { provideHttpClient, withXhr } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { User } from './user';
import { UserProfileComponent } from './user-profile.component';
import { UserService } from './user.service';
import { MockUserService } from '../../testing/user.service.mock';

describe('UserProfileComponent', () => {
  let harness: RouterTestingHarness;
  let userService: UserService;
  let httpTestingController: HttpTestingController;
  let appRef: ApplicationRef;
  const chrisId = 'chris_id';

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [UserProfileComponent],
      providers: [
        UserService,
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        provideRouter([{ path: 'users/:id', component: UserProfileComponent }]),
      ],
    });

    /**
     * NEVER mock/stub routing. Use the `RouterTestingHarness`. Similar benefits to Material testing harnesses.
     * @link https://angular.dev/guide/routing/testing#best-practices-for-router-testing
     * "Prefer real implementations when possible for more realistic tests. If real implementations
     * aren't feasible (e.g., external APIs), use fakes that approximate the real behavior.
     * Use mocks or stubs only as a last resort, as they can make tests brittle and less reliable."
     */
    harness = await RouterTestingHarness.create();
    userService = TestBed.inject(UserService);
    httpTestingController = TestBed.inject(HttpTestingController);
    appRef = TestBed.inject(ApplicationRef);
  });

  afterEach(() => httpTestingController.verify());

  async function flushUserRequest(
    id: string,
    user: User | null,
  ): Promise<void> {
    // https://angular.dev/guide/http/testing
    TestBed.tick();
    httpTestingController.expectOne(`${userService.userUrl}/${id}`).flush(user);
    await appRef.whenStable();
  }

  it('should create the component', async () => {
    // Docs: "Router navigation is asynchronous. Use async/await to properly handle timing in your tests."
    const component = await harness.navigateByUrl(
      `/users/${chrisId}`,
      UserProfileComponent,
    );
    await flushUserRequest(chrisId, null);

    expect(component).toBeTruthy();
  });

  it('should navigate to a specific user profile', async () => {
    const expectedUser: User = MockUserService.testUsers[0];
    const component = await harness.navigateByUrl(
      `/users/${chrisId}`,
      UserProfileComponent,
    );
    await flushUserRequest(chrisId, expectedUser);

    expect(component.user.value()).toEqual(expectedUser);
  });

  it('should navigate to the correct user when the id parameter changes', async () => {
    const firstUser: User = MockUserService.testUsers[0];
    const secondUser: User = {
      _id: 'pat_id',
      name: 'Pat',
      age: 37,
      company: 'IBM',
      email: 'pat@something.com',
      role: 'editor',
      avatar: 'https://gravatar.com/avatar/pat',
    };
    const component = await harness.navigateByUrl(
      `/users/${firstUser._id}`,
      UserProfileComponent,
    );
    await flushUserRequest(firstUser._id, firstUser);
    expect(component.user.value()).toEqual(firstUser);

    await harness.navigateByUrl(
      `/users/${secondUser._id}`,
      UserProfileComponent,
    );
    await flushUserRequest(secondUser._id, secondUser);

    expect(component.user.value()).toEqual(secondUser);
  });

  it('should have `null` for the user for a bad ID', async () => {
    const component = await harness.navigateByUrl(
      '/users/badID',
      UserProfileComponent,
    );
    await flushUserRequest('badID', null);

    expect(component.user.value()).toBeNull();
  });

  it('should set error data on resource error', async () => {
    const component = await harness.navigateByUrl(
      `/users/${chrisId}`,
      UserProfileComponent,
    );
    TestBed.tick();
    httpTestingController
      .expectOne(`${userService.userUrl}/${chrisId}`)
      .flush(
        { title: 'Error Title' },
        { status: 500, statusText: 'Test Error' },
      );
    await appRef.whenStable();

    expect(component.error()).toEqual({
      help: 'There was a problem loading the user – try again.',
      httpResponse: jasmine.any(String),
      message: 'Error Title',
    });
    expect(component.error().httpResponse).toContain('500');
  });
});
