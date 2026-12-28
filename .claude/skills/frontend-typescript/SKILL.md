---
name: frontend-typescript
description: How otelo writes frontend TypeScript on Solid 2. Where a component lives, what its file is called, what it exports, the order inside the file, how its types are shaped, how everything is named, and where Solid 2 differs from Solid 1. Invoke before creating or editing any .ts or .tsx file under packages/, and before reviewing frontend code.
metadata:
  internal: true
---

# Writing the frontend TypeScript

Rules for every `.ts` and `.tsx` in `packages/`. Copy `packages/ui/src/QueryInput/`.

## Generated files

Never write `packages/api/openapi.json` or `packages/api/src/schema.ts` by hand, not one
line of them. They come only from `mise run api:generate`. To change one, change the Rust
handler or its types and regenerate. Keep everything the generator writes, even lines your
change did not touch.

## Where it lives

- Pure components in `packages/ui`, the ones that show data in `packages/viz`, icons in
  `packages/icons`. None of them imports `@otelo/api`. The app wraps them with data.
- A component that reaches the daemon, or lays out a whole page, stays in `packages/app`.
- What the tests of several packages share, in `packages/testing`.

## File names

- One component per file.
- Public component: CamelCase, `SidePanel.tsx`.
- Private component: kebab-case, `query-input-suggestions.tsx`.
- Several sub-components: a directory, public one in `index.tsx`, private ones beside it.

## Exports

Never export what only its own file or directory uses, props interfaces included.

## Order in a file

Imports, constants, types, components, helpers.

- Exported before private.
- Props interface directly above the component that takes them.
- A helper's own types directly above that helper.

## Types

- `interface` over `type`. `type` only for a union or a non-object alias.
- Named types only. No anonymous object on a field, no intersection around an inline union.
- Make invalid states unrepresentable. Three states are three shapes, not four optional
  fields.
- An optional field must earn it, and the code says what its absence means.

### Unions

```ts
type Following = FollowingToken | FollowingWhitespace | FollowingNothing;

interface FollowingToken {
  readonly kind: "token";
  readonly tokenType: TokenType;
  readonly word: string;
}
```

- Named interfaces extending a shared base where there is one. Union alias above them.
- The discriminator is named for what it tells apart: `kind`, `state`, `view`, `variant`.
  A component's props union takes one the same way.
- Lower-case tags, as the daemon writes its own: `"attribute"`, `"builtin"`.
- A discriminator off the wire keeps its name and its tags. `FieldSource` is the daemon's
  shape, not yours.
- Branch with `following.kind === "token"`, or with a `switch` of statements.
- Map a discriminator to a value with a `Record<Kind, …>`, where a missing tag does not
  compile. A `switch` that returns from every case fails the `consistent-return` lint.

## Solid 2

The UI runs on Solid 2, newer than your training, so code written from memory comes out as
Solid 1. Look an API up at https://v2.solidjs.com before you use it.

- **Writes are staged.** A setter commits on the next microtask. A read right after it
  returns the old value, and the DOM still shows the old state. A handler that focuses,
  scrolls to or measures what it just changed calls `flush()` after the write, as
  `Select.openList` does.
- **Effects have two phases.** `createEffect(() => source(), (value) => { … })` reads in the
  first function and acts in the second, which returns its cleanup.
- **State that follows a source and can still be edited** is a writable derived signal,
  `createSignal(() => props.value)`. It resets when the source changes.
- **A prop read once on purpose** goes through `untrack(() => props.initialSpanId)`. Every
  other prop read sits in JSX, a memo or the first function of an effect.
- **The daemon's API comes from `ApiContext`.** A component reads `useContext(ApiContext)`,
  and a helper that calls the daemon takes the `Api` as its first argument.
- **Fetching goes through `createFetch`** in `fetch.ts`, which wraps `useQuery` of
  `@tanstack/solid-query`. Each caller names its query, so two fetches with the same key
  keep apart in the cache. Solid holds every reader of a changed key until the answer
  lands, and everything else the same write changed with it, so acknowledge the wait.
- **A chart waits for its own request only** when the range changes. `createRangeFetch`,
  `createWholeRangeFetch` and `createListState` pass a `subject`, the key without the range.
  While the subject stays the same, the last answer stays shown until the next lands, also on
  the way back to a range the cache still has. Two fetches of the range without a `subject`
  hold each other. Pass `fetched.loading()` to the `loading` of the panel, which marks it.
- **A condition around several sections** checks `fetched.failed()` before it reads the data,
  as `isServiceSilent` does, or one failed request replaces them all with its error.
- **A control that echoes its own source** reads it through `latest(range.since)`, or it lags a click
  and a second click builds on the old value. The `latest()` read sits in the control's
  own JSX: a memo or projection derived from a held value stays held, even when it reads
  through `latest()`. A handler that builds the next value on a held one reads it through
  `latest()` too, as `list.addTerm` does. `loading()` shows the wait. A fetch that joins a
  key another one shows skips the reload on mount, or the reload holds whatever mounted
  it, such as the widget editor.
- **A form whose edits feed a preview** puts the preview behind `<Loading on={…}>`, keyed
  on what the form edits, as `WidgetEditor` does. Its fallback is the skeleton the widget
  draws until its first answer, `DashboardWidgetSkeleton` around the `ChartSkeleton` of viz.
  Each edit then commits at once and the form reads its state plainly. Never read such a
  form through `latest()`: a `<Show>` whose condition flips during the hold mounts its
  branch on the new value, the branch's accessor re-checks the old one and throws, and the
  whole app stops updating.
- **A loading flag renders as text** in an element that stays mounted, as `PageBar` does. A
  live region announces only a change to an element already in the page.
- **Fetched rows are a store a reload merges into by position**, since the daemon's rows
  carry no `id`. A row kept past the next answer turns into whatever record lands at its
  index, so a selection keeps `snapshot(row)`, as `TracesPage` does.
- **An answer read as one value goes through `createWholeFetch`** or
  `createWholeRangeFetch`. The store of `createFetch` tracks each value of an answer, so a
  chart over thousands of points subscribes to every one of them. The whole fetch hands
  the answer to the store inside a function, which no store looks into, and its readers
  re-run once per answer. Freezing an answer does not keep it out of the store.
- **A list of objects a memo builds anew** goes through `<For keyed={false}>`, or keyed
  by a stable field, as `Table` keys rows by `rowKey`. Keyed by identity, every refresh
  throws away and rebuilds each row. A list that can come from a `latest()` value has a key
  that covers everything its row shows, since a kept row keeps showing its old item through
  the hold. `RangePicker` keys its label parts by position, dimness and text, and `Select`
  keys its options by value and label.
- **A `<For>` row reads `index()` in its JSX** or in a `<Show>` condition. The row function
  itself runs untracked.
- **One value compared in every row**, a selection or an open item, is a
  `createProjection` map that each row reads by its own key, as `Table` does with
  `selectedKey`. A change then re-runs the two rows that flipped. A component whose value
  can come from `latest()` compares in each row instead, as `Select` does, since the
  projection stays held.
- **Every read of fetched data sits under an `<Errored>`**: `FetchErrorBoundary` around
  content, and an `<Errored fallback={…}>` drawing the same element without the data
  elsewhere. A request that fails for a new key with no boundary above leaves the hold
  open, and the page stops answering. A view keyed on what it fetches, as `TracePage`
  keys `TraceView` by the trace id, never changes key, so its reads need no boundary.
- **Cleanups only release.** `onCleanup` and the cleanup an effect returns clear timers,
  remove listeners and abort requests, and leave signals untouched. Libraries still write
  in theirs, the solid-query hook among them.

The typecheck rejects the Solid 1 form. This is the Solid 2 one:

| Solid 1                          | Solid 2                                               |
| -------------------------------- | ----------------------------------------------------- |
| `<Index>`                        | `<For keyed={false}>`                                 |
| `onMount`                        | `onSettled`                                           |
| `on(source, fn)`                 | the first function of `createEffect`                  |
| `batch`                          | nothing, since writes batch already                   |
| `splitProps`, `mergeProps`       | `omit`, `merge`                                       |
| `classList`                      | `class={["base", { "opacity-60": loading() }]}`       |
| `<Dynamic component={…}>`        | `const PickedIcon = dynamic(() => …)`                 |
| `aria-expanded={open()}`         | `aria-expanded={open() ? "true" : "false"}`           |
| `tabIndex`, `on:keydown`         | `tabindex`, `onKeyDown`                               |
| `<A activeClass>`                | `<a>` styled with `data-active:`                      |
| `solid-js/web`, `JSX`            | `@solidjs/web`                                        |

A boolean `aria-*` value renders as an empty attribute, which `aria-selected:` and the
other Tailwind variants do not match.

`AppRoot` gives the router no `preloadLinks`, so it preloads no link, since no route has a
`preload` function.

## Tests

A `.ts` test covers a module in Node. A `.tsx` test renders components in Chromium, through
Vitest browser mode, with the real styles and the dev build of Solid.

- Every dependency arrives through a context or an argument. `mountApp(api, path)` mounts the
  whole app at a route, `mountWithApi(api, view)` one component under the API, and
  `mountView(view)` from `@otelo/testing` a component of `ui` or `viz`. Each unmounts when its
  test finishes.
- `createFakeApi({ getLogs: … })` is the daemon. An endpoint the test leaves out fails its
  request with its name. `createHeldAnswers` and `createDeferred` hold an answer, so the test
  acts while the request waits.
- The test acts as a user: `userEvent` and `page` locators from `vitest/browser`, and
  `pressPointerAt`, `movePointerTo` and `releasePointer` for a drag.
- The interaction runs inside `captureArtifact`, and the test ends with
  `expectNoReactivityMistakes(artifact)`. A cost is pinned with `expectRerunBudget` over one
  interaction.

A change is done when `mise check` passes and a test of each page it touches captures no
reactivity mistake. `node_modules/solid-js/skills/reactivity-diagnostics/SKILL.md` explains
each code a capture or the browser console reports.

## Names

- A name says what the thing is, in full. A lone verb almost never does.
- Functions take a verb *and* what it acts on: `lexQuery`, `splitIntoPieces`.
- The verb is the domain action, never the machinery it is built from.
- A qualifier is not a description: `applyOnce` says how many, not what.
- Components are named for what they draw.
- Constants for what they hold: `TOKEN_CLASSES`, not `TOKENS`.

## No comments

- None. A comment means the code is not self-documenting. Rename or reshape until it is.
- The only one that earns its place is intent the code cannot express. Nothing else does.
- Delete the ones you meet that do not.
