# Component Harnesses

Angular Material has "component harnesses" that allow us to interact with the components in a way reads more like a user and less like a developer who can manually call the component's API.

## Benefits:

Harnesses offer several benefits. The following is from the [Angular docs on component harnesses](https://angular.dev/guide/testing/component-harnesses-overview), with added context.

- They make tests less brittle by insulating themselves against implementation details of a component, such as its DOM structure or CSS classes.
  - Without a harness: `const selectTrigger = fixture.debugElement.query(By.css('.mat-select-trigger'));`
  - With a harness `const select = await loader.getHarness(MatSelectHarness)`
  - Libraries like Material can and will change their classes because they are not meant for you. `.mdc-select-trigger` has become `.mat-select-trigger` before, and anything targeting that would break.
- They make tests become more readable and easier to maintain. Autocomplete on Material component properties and methods give you context on what you can do with the Material component and what state it has, with typing.
  - Without a harness: `selectTrigger.triggerEventHandler('click', {});`. No typing to that trigger.
  - With a harness: `await select.open();`. Typing to the `select` to give interaction options like `open()`.
- Simulate events more accurately. For example, testing typing into an input
  - Without: Does not call any event, like a `(click)` event. Does not automatically `blur()` a field (focus then unfocus, triggering validation).
  - With: Handles all of the above
- Resolve timing issues. Does your code `fixture.detectChanges()`? Does it `fixture.whenStable()`? No, but tests without that need it. And there can be cases where tests do not block until something is done unless you do that excessively.
  - Without a harness: `selectTrigger.triggerEventHandler('click', {}); fixture.detectChanges(); await fixture.whenStable();`
  - With a harness: `await select.open();`

For more examples,

- [Material's component harness documentation page](https://material.angular.dev/guide/using-component-harnesses).
- Each component hasss an example of its harness: https://material.angular.dev/components/button/examples#button-harness

## Example: One way to test forms even with three possible form APIs

For example, rather than updating a username form field's value like the followwing

- (Signal forms) - `name.set('Chris Smith');`
- (Reactive forms) - `name.patchValue('Chris Smith');`
- (Model driven forms (ngModel)) - `name.set('Chris Smith');`

We can use the harness to set the value like this: `await nameInput.setValue('Chris Smith');`

The value will be set by simulating keypresses that correspond to the given value and automatically trigger events
like key pressses or blur events, which handles events you have tied to the input in the template. For example,
did you add a (click) binding to that input? The harness will trigger that, but directly calling a form API directly does not.
Without a harness, you would also need to call more things only tests need to call, but harnesses handle that.
And the larger picture: a user does not "patch a form's value". They set the value by typing into
an input. `setValue()` of the input harness is still a bit of an abstract name, but it is consistently setting
a value and not `patchValue` or `.update()` the value or other verbiage specific to one of Angular's three form APIs, and harnesses handle
the events stuff without you needing to remember that.

Your professor the whole time they read this was dying to say "now you are not exposing an implementation detail!
The name field doesn't even need to be public to the template! 🤓☝️". They're actually based for
saying this, but you won't appreciate that until you have maintained real code for awhile. Here's
some more tangible reasons:

## Before and After

You get typing and autocomplete for new methods that the harnesses have that normal
tests do not have. Check out how you would open a select and pick an option WITHOUT harnesses.

BEFORE harnesses

```ts
const selectTrigger = fixture.debugElement.query(By.css('.mat-select-trigger'));
selectTrigger.triggerEventHandler('click', {});
fixture.detectChanges();
await fixture.whenStable();
const options = document.querySelectorAll('.mat-select-panel mat-option');
options[1].click(); Click the second option, "Bug".
fixture.detectChanges();
await fixture.whenStable();
```

- That `fixture.debugElement.query(By.css` and `document.querySelectorAll` have **no typing** for their properties and methods at all. No clue that you need to call `triggerEventHandler('click', {})`.
- That `.mat-select-trigger` **CSS class is not intended by the library to be a part of the end user's API**. That is how the library applies classes to its internal implementation, and are not meant for users to rely on. **Material could change it at any time. In fact, this has happened a few times and has caused pain for people who didn't use better testing practices like harnesses**. There are more ways to have robust selectors for things in the template, but the harness API is what the Material team handmade for people to have stability.
- Needing `fixture.detectChanges()` and `await fixture.whenStable()` is pure test overhead that is only needed for tests that don't have convenience built into them like harnesses provide.

AFTER with a harness:

```ts
const select = await loader.getHarness(MatSelectHarness);
await select.open();
const bugOption = await select.getOption({ text: "Bug" });
await bugOption.click();
```

- Fully typed with available state and methods on the select and its options.
  Getting via a harness and then drilling down with `text`. There are more predicates for the `with` than `text`, but
  if you mistype or try to BS, the harness typing will be like "bro there is no 'textt', you meant 'text' or one of a few other options."
  Whereas you get no help with what you can do to something accessed by querying by css or `querySelectorAll`.
  And rather than having to guess to call `triggerEventHandler('click', {})`, you just get autocomplete to call `.open()`.
  And do you remember the rivetting part of these comments where it said "The value will be set by simulating keypresses
  that correspond to the given value". Here's a confession: that was ripped directly from hovering `setValue()` in the harness code below.
  That's not plaigarism, that's just reading the helpful hover text you get when you hover the methods that the harnesses can autocomplete
  for you. You don't get that with the `querySelectorAll` approach. No type info, no autocomplete, no jump to the source definition or the documentation.
- None of that `fixture.detectChanges()` and `await fixture.whenStable()` jank. The harnesses abstract that stuff out, and when you `await` the promise from awaiting the harness or an event you call on it, the test blocks until the harness has done its thing.
- Were that example to include if the select or its options are disabled, the harness also has state like `isDisabled()`, where as without a harness, you have even more untyped stuff to guess and need to query in the template.
