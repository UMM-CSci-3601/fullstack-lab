import {
  Component,
  ChangeDetectionStrategy,
  inject,
  computed,
  ResourceRef,
} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { injectParams } from 'ngxtension/inject-params';
import { HttpErrorResponse } from '@angular/common/http';
import { UserCardComponent } from './user-card.component';
import { rxResource } from '@angular/core/rxjs-interop';
import { UserService } from './user.service';
import { User } from './user';

@Component({
  selector: 'app-user-profile',
  templateUrl: './user-profile.component.html',
  styleUrls: ['./user-profile.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [UserCardComponent, MatCardModule],
})
export class UserProfileComponent {
  private userService = inject(UserService);

  // The Angular team recommends something like ngxtension for routing signal utils
  // https://www.reddit.com/r/angular/comments/1uq0xfu/comment/ow6rcfa/
  private id = injectParams<string>('id');

  /**
   * Resources provide a GET's state as signals.
    - `value`
    - `status` which includes loading or errored stages
    - `error`
    - `isLoading` boolean
    - `hasValue`, which can actually narrow `value()` down, like if it was `T | undefined` down to `T`
    - Additionally, resources can manually reloaded with `.reload()`
      There is no equivalent for mutative HTTP calls yet. If a promise is needed rather than a subscribe,
      use `firstValueFrom` from RXJS to get the first value of an HttpClient call as a promise.
   */
  user: ResourceRef<User | undefined> = rxResource({
    params: () => {
      const id = this.id();
      // If `params` returns `undefined`, the `stream` is skipped
      return id ? id : undefined;
    },
    stream: ({ params }) => this.userService.getUserById(params),
  });

  // The `error` will initially have empty strings for all its components.
  error = computed<{
    help: string;
    httpResponse: string;
    message: string;
  }>(() => {
    const error = this.user.error();
    if (error instanceof HttpErrorResponse) {
      return {
        help: 'There was a problem loading the user – try again.',
        httpResponse: error.message,
        message: error.error?.title ?? '',
      };
    }
    return { help: '', httpResponse: '', message: '' };
  });
}
