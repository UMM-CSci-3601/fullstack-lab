import { MatSnackBarModule } from '@angular/material/snack-bar';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AddUserFormModel, AddUserFormService } from './add-user.form.service';
import { User } from './user';
import { MockUserService } from '../../testing/user.service.mock';
import { UserService } from './user.service';

describe('AddUserFormService model conversions', () => {
  let service: AddUserFormService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MatSnackBarModule],
      providers: [
        { provide: UserService, useClass: MockUserService },
        provideRouter([]),
      ],
    });
    service = TestBed.inject(AddUserFormService);
  });

  describe('formToDomainModel', () => {
    it('converts the form model and defaults a null age to 15', () => {
      const formModel: AddUserFormModel = {
        name: 'Chris Smith',
        age: null,
        company: 'Ohmnet',
        email: 'chris@example.com',
        role: 'admin',
      };

      expect(service.formToDomainModel(formModel)).toEqual({
        name: 'Chris Smith',
        age: 15,
        company: 'Ohmnet',
        email: 'chris@example.com',
        role: 'admin',
      });
    });
  });

  describe('domainToFormModel', () => {
    it('converts a domain user without server-only fields', () => {
      const domainModel: User = {
        _id: 'user-123',
        name: 'Chris Smith',
        age: 27,
        company: 'Ohmnet',
        email: 'chris@example.com',
        role: 'admin',
        avatar: 'https://example.com/avatar.png',
      };

      expect(service.domainToFormModel(domainModel)).toEqual({
        name: 'Chris Smith',
        age: 27,
        company: 'Ohmnet',
        email: 'chris@example.com',
        role: 'admin',
      });
    });
  });
});
