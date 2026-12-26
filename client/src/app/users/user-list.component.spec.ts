import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable } from 'rxjs';
import { MockUserService } from '../../testing/user.service.mock';
import { User } from './user';
import { UserCardComponent } from './user-card.component';
import { UserListComponent } from './user-list.component';
import { UserService } from './user.service';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatInputHarness } from '@angular/material/input/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { MatRadioButtonHarness } from '@angular/material/radio/testing';

describe('User list', () => {
  let userList: UserListComponent;
  let fixture: ComponentFixture<UserListComponent>;
  let userService: UserService;
  let loader: HarnessLoader;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [UserListComponent, UserCardComponent],
      providers: [
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        { provide: UserService, useClass: MockUserService },
        provideRouter([]),
      ],
    });

    fixture = TestBed.createComponent(UserListComponent);
    userList = fixture.componentInstance;
    userService = TestBed.inject(UserService);
    loader = TestbedHarnessEnvironment.loader(fixture);
  });

  it('should initialize with serverFilteredUsers available', () => {
    const users = userList.serverFilteredUsers();
    expect(users).toBeDefined();
    expect(Array.isArray(users)).toBe(true);
  });

  it("should call getUsers() when user's role changes", async () => {
    const spy = spyOn(userService, 'getUsers').and.callThrough();
    const roleField = await loader.getHarness(
      MatSelectHarness.with({ label: 'Role' }),
    );
    await roleField.clickOptions({ text: 'Admin' });
    expect(spy).toHaveBeenCalledWith({ role: 'admin', age: undefined });
  });

  it("should call getUsers() when user's changes", async () => {
    const spy = spyOn(userService, 'getUsers').and.callThrough();
    const ageField = await loader.getHarness(
      MatInputHarness.with({ label: 'Age' }),
    );
    await ageField.setValue('25');
    expect(spy).toHaveBeenCalledWith({ role: undefined, age: 25 });
  });

  it('should apply the name and company form values to local filtering', async () => {
    const filterSpy = spyOn(userService, 'filterUsers').and.returnValue([]);
    const nameField = await loader.getHarness(
      MatInputHarness.with({ label: 'Name' }),
    );
    const companyField = await loader.getHarness(
      MatInputHarness.with({ label: 'Company' }),
    );

    await nameField.setValue('Chris');
    await companyField.setValue('UMM');

    expect(filterSpy).toHaveBeenCalledWith(jasmine.any(Array), {
      name: 'Chris',
      company: 'UMM',
    });
  });

  it('should render both card and list display modes', async () => {
    spyOn(userService, 'filterUsers').and.returnValue(
      MockUserService.testUsers,
    );

    const listMode = await loader.getHarness(
      MatRadioButtonHarness.with({ label: 'List' }),
    );
    await listMode.check();
    expect(
      fixture.nativeElement.querySelectorAll('.user-list-item').length,
    ).toBe(MockUserService.testUsers.length);
    expect(
      fixture.nativeElement.querySelectorAll(
        '.user-cards-container app-user-card',
      ).length,
    ).toBe(0);

    const cardMode = await loader.getHarness(
      MatRadioButtonHarness.with({ label: 'Card' }),
    );
    await cardMode.check();
    expect(
      fixture.nativeElement.querySelectorAll(
        '.user-cards-container app-user-card',
      ).length,
    ).toBe(MockUserService.testUsers.length);
    expect(
      fixture.nativeElement.querySelectorAll('.user-list-item').length,
    ).toBe(0);
  });

  it('should not show error message on successful load', () => {
    expect(userList.errMsg()).toBeUndefined();
  });
});

/*
 * This test is a little odd, but illustrates how we can use stubs
 * to create mock objects (a service in this case) that be used for
 * testing. Here we set up the mock UserService (userServiceStub) so that
 * _always_ fails (throws an exception) when you request a set of users.
 */
describe('Misbehaving User List', () => {
  let userList: UserListComponent;
  let fixture: ComponentFixture<UserListComponent>;

  let userServiceStub: {
    getUsers: () => Observable<User[]>;
    filterUsers: () => User[];
  };

  beforeEach(() => {
    // stub UserService for test purposes
    userServiceStub = {
      getUsers: () =>
        new Observable((observer) => {
          observer.error('getUsers() Observer generates an error');
        }),
      filterUsers: () => [],
    };
  });

  // Construct the `userList` used for the testing in
  // the `it` statement below.
  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [UserListComponent],
      // providers:    [ UserService ]  // NO! Don't provide the real service!
      // Provide a test-double instead
      providers: [
        {
          provide: UserService,
          useValue: userServiceStub,
        },
        provideRouter([]),
      ],
    });
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(UserListComponent);
    userList = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("generates an error if we don't set up a UserListService", () => {
    // If the service fails, we expect the `serverFilteredUsers` signal to
    // be an empty array of users.
    expect(userList.serverFilteredUsers())
      .withContext("service can't give values to the list if it's not there")
      .toEqual([]);
    // We also expect the `errMsg` signal to contain the "Problem contacting…"
    // error message. (It's arguably a bit fragile to expect something specific
    // like this; maybe we just want to expect it to be non-empty?)
    expect(userList.errMsg())
      .withContext('the error message will be')
      .toContain('Problem contacting the server – Error Code:');
  });
});
