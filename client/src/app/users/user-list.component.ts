import {
  Component,
  computed,
  signal,
  inject,
  ChangeDetectionStrategy,
  Signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatOptionModule } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { catchError, of, switchMap, tap } from 'rxjs';
import { User, UserRole } from './user';
import { UserCardComponent } from './user-card.component';
import { UserService } from './user.service';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { form, FormField, max, min } from '@angular/forms/signals';

type UserListModel = {
  name: string;
  age: number | null;
  role: UserRole | '';
  company: string;
  viewType: 'card' | 'list';
};

/**
 * A component that displays a list of users, either as a grid
 * of cards or as a vertical list.
 *
 * The component supports local filtering by name and/or company,
 * and remote filtering (i.e., filtering by the server) by
 * role and/or age. These choices are fairly arbitrary here,
 * but in "real" projects you want to think about where it
 * makes the most sense to do the filtering.
 */
@Component({
  selector: 'app-user-list-component',
  templateUrl: 'user-list.component.html',
  styleUrls: ['./user-list.component.scss'],
  providers: [],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatOptionModule,
    MatRadioModule,
    UserCardComponent,
    MatListModule,
    RouterLink,
    MatButtonModule,
    MatTooltipModule,
    MatIconModule,
    FormField,
  ],
})
export class UserListComponent {
  // userService the `UserService` used to get users from the server
  private userService = inject(UserService);
  // snackBar the `MatSnackBar` used to display feedback
  private snackBar = inject(MatSnackBar);

  protected userModelServerFields = signal<{
    role: UserRole | ''; // still should use an empty string as fallback for a string
    age: number | null; // signal forms are fine with `null` for defaults for numbers
  }>({ role: '', age: null });

  protected userFormServerFields = form<Pick<UserListModel, 'role' | 'age'>>(
    this.userModelServerFields,
    (schema) => {
      // `min`/`max` and other form field validators should be set here and not in the HTML
      // If you copy something from the docs or online, Angular will yell at you to just do this
      min(schema.age, 0);
      max(schema.age, 200);
    },
  );

  protected userModelClientFields = signal<{
    name: string; // signal forms for strings typically will typically default to empty strings
    company: string;
    viewType: 'card' | 'list'; // exact option expected
  }>({
    name: '',
    company: '',
    viewType: 'card',
  });

  protected userFormClientFiltered = form<
    Pick<UserListModel, 'name' | 'company' | 'viewType'>
  >(this.userModelClientFields);

  errMsg = signal<string | undefined>(undefined);

  // The `Observable`s used in the definition of `serverFilteredUsers` below need
  // observables to react to, i.e., they need to know what kinds of changes to respond to.
  // We want to do the age and role filtering on the server side, so if either of those
  // text fields change we want to re-run the filtering. That means we have to convert both
  // of those _signals_ to _observables_ using `toObservable()`. Those are then used in the
  // definition of `serverFilteredUsers` below to trigger updates to the `Observable` there.
  private user$ = toObservable<Pick<UserListModel, 'role' | 'age'>>(
    this.userModelServerFields,
  );

  // We ultimately `toSignal` this to be able to access it synchronously, but we do all the RXJS operations
  // "inside" the `toSignal()` call processing and transforming the observables there.
  serverFilteredUsers: Signal<User[]> =
    // This `combineLatest` call takes the most recent values from these two observables (both built from
    // signals as described above) and passes them into the following `.pipe()` call. If either of the
    // `userRole` or `userAge` signals change (because their text fields get updated), then that will trigger
    // the corresponding `userRole$` and/or `userAge$` observables to change, which will cause `combineLatest()`
    // to send a new pair down the pipe.
    toSignal(
      this.user$.pipe(
        // `switchMap` maps from one observable to another. In this case, we're taking `role` and `age` and passing
        // them as arguments to `userService.getUsers()`, which then returns a new observable that contains the
        // results.
        switchMap((user) =>
          this.userService.getUsers({
            role: user.role === '' ? undefined : user.role,
            age: user.age !== null ? user.age : undefined,
          }),
        ),
        // `catchError` is used to handle errors that might occur in the pipeline. In this case `userService.getUsers()`
        // can return errors if, for example, the server is down or returns an error. This catches those errors, and
        // sets the `errMsg` signal, which allows error messages to be displayed.
        catchError((err) => {
          if (!(err.error instanceof ErrorEvent)) {
            this.errMsg.set(
              `Problem contacting the server – Error Code: ${err.status}\nMessage: ${err.message}`,
            );
          }
          this.snackBar.open(this.errMsg() ?? '', 'OK', { duration: 6000 });
          // `catchError` needs to return the same type. `of` makes an observable of the same type, and makes the array still empty
          return of<User[]>([]);
        }),
        // Tap allows you to perform side effects if necessary
        tap(() => {
          // A common side effect is printing to the console.
          // You don't want to leave code like this in the
          // production system, but it can be useful in debugging.
          // console.log('Users were filtered on the server')
        }),
      ),
      { initialValue: [] },
    );

  // No need for fancy RXJS stuff. We do the fancy RXJS stuff where we call `toSignal`, i.e., up in
  // the definition of `serverFilteredUsers` above.
  // `computed()` takes the value of one or more signals (`serverFilteredUsers` in this case) and
  // _computes_ the value of a new signal (`filteredUsers`). Angular recognizes when any signals
  // in the function passed to `computed()` change, and will then call that function to generate
  // the new value of the computed signal.
  // In this case, whenever `serverFilteredUsers` changes (e.g., because we change `userName`), then `filteredUsers`
  // will be updated by rerunning the function we're passing to `computed()`.
  filteredUsers = computed<User[]>(() => {
    const serverFilteredUsers = this.serverFilteredUsers();
    return this.userService.filterUsers(serverFilteredUsers, {
      name: this.userModelClientFields().name,
      company: this.userModelClientFields().company,
    });
  });
}
