import { provideHttpClient, withXhr } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UserService } from '../users/user.service';
import { Company } from './company';
import { CompanyListComponent } from './company-list.component';

describe('CompanyListComponent', () => {
  let component: CompanyListComponent;
  let fixture: ComponentFixture<CompanyListComponent>;
  let httpTestingController: HttpTestingController;
  let appRef: ApplicationRef;

  const testCompanies: Company[] = [
    {
      _id: 'company1',
      count: 1,
      users: [{ _id: 'user1', name: 'User 1' }],
    },
    {
      _id: 'company2',
      count: 2,
      users: [
        { _id: 'user2', name: 'User 2' },
        { _id: 'user3', name: 'User 3' },
      ],
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyListComponent],
      providers: [
        UserService,
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
      ],
    });

    fixture = TestBed.createComponent(CompanyListComponent);
    component = fixture.componentInstance;
    httpTestingController = TestBed.inject(HttpTestingController);
    appRef = TestBed.inject(ApplicationRef);
    fixture.detectChanges();
  });

  afterEach(() => httpTestingController.verify());

  it('should load companies through the resource', async () => {
    // https://angular.dev/guide/http/testing
    TestBed.tick();
    const request = httpTestingController.expectOne(
      TestBed.inject(UserService).usersByCompanyUrl,
    );
    request.flush(testCompanies);
    await appRef.whenStable();

    expect(component).toBeTruthy();
    expect(component.companies.value()).toEqual(testCompanies);
  });
});
