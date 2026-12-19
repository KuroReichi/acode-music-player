# Page Context and Route Registration

`PageProvider` owns the visible route list and active page. `usePage()` is the public hook for navigation components and page content.

## Provider contract

`PageProvider` imports route registrations from `src/interface/routes/*`, sorts them by `page.index`, and exposes both the full registration list and the pages available in the current orientation. The routes are Main, Queue, Library, and Settings; Queue declares `orientation: "landscape"`, while Main has no orientation restriction. A page without an `orientation` field is visible in both orientations.

The page type is defined in `src/types/PageDefinition.d.ts` (the TypeScript import path omits the declaration-file extension):

```ts
import type { ComponentType } from "react";
import type { Orientation } from "src/context/lib/Orientation";

export interface PageDefinition {
  index: number;
  orientation?: Orientation;
  label: string;
  icon: IconTypes;
  component: ComponentType;
}
```

Route modules return a `PageRegistration`. A simplified landscape-only route looks like this:

```tsx
import type React from "react";
import type { PageRegistration } from "src/types/PageDefinition";

function QueuePage(): React.JSX.Element {
  return <main>Queue content</main>;
}

export default (): PageRegistration => ({
  page: {
    index: 1,
    orientation: "landscape",
    label: "Queue",
    icon: "queue_music",
    component: QueuePage
  }
});
```

If the route registration list is empty, `PageProvider` throws `PageProvider requires at least one registered route.` Keep at least one route visible in each supported orientation. The current `Main` route has no orientation restriction, so a page remains available in portrait and landscape. Index values need not be contiguous; preserve them when filtering routes.

## `usePage()` values

| Value                       | Purpose                                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------------------ |
| `registeredPages`           | All registered routes, including routes hidden by orientation. `AppContent` keeps these mounted. |
| `pages`                     | Routes currently available for navigation in the screen orientation.                             |
| `orientation`               | The same orientation value used to filter routes.                                                |
| `activePage`                | The current visible route definition.                                                            |
| `activePageIndex`           | The visible route index, including an immediate fallback if the current index becomes hidden.    |
| `setActivePageIndex(index)` | Select a visible route by index or updater function; unavailable indexes are ignored.            |

`AppContent` renders every entry in `registeredPages` inside a stable keyed wrapper. It shows the active wrapper and hides the others with `display: none` and the `hidden`/`aria-hidden` attributes. Because inactive route components are not removed from the React tree, their local state survives page navigation. Conditional children inside a route can still unmount when their rendering condition changes.

```tsx
import type React from "react";
import { usePage } from "src/context";

function AppContent(): React.JSX.Element {
  const { registeredPages, activePageIndex } = usePage();

  return (
    <main>
      {registeredPages.map((page) => {
        const Page = page.component;
        const isActive = page.index === activePageIndex;

        return (
          <div
            key={page.index}
            hidden={!isActive}
            aria-hidden={!isActive}
            style={{ display: isActive ? "flex" : "none" }}>
            <Page />
          </div>
        );
      })}
    </main>
  );
}
```

All registered page components mount on the first render, including routes that are not currently visible. Their effects and subscriptions continue while hidden; gate page-specific background work using the active index when it should only run for the visible page. Navigation components should use `pages` from `usePage()` rather than a separate hard-coded route list.

## Rotation behavior

When orientation changes, restricted routes may disappear from `pages` and navigation, but they remain in `registeredPages` and stay mounted by `AppContent`. The active index is in-memory React state initialized to the first registered route; it is not persisted. If the active route becomes unavailable, `activePage` immediately resolves to the first available page in the same render, and an effect synchronizes the in-memory index to that fallback. `setActivePageIndex()` validates against visible routes, so hidden indexes cannot become active.

Current behavior:

- Rotate from landscape Queue to portrait: Queue is hidden from navigation, Main becomes active, and the portrait Main page shows its queue panel. The hidden Queue route retains its component state.
- Rotate back to landscape: Queue returns to navigation; Main stays active until the user selects Queue, and Queue’s prior state is still present.
- The landscape Queue route remains mounted when hidden and retains its search query. The portrait Main route conditionally renders a separate QueuePanel; that panel unmounts in landscape, so its search query is reset when it is rendered again.
- Start in portrait and rotate to landscape: Main remains active and Queue becomes selectable.
- Switching between pages hides rather than unmounts them, preserving local state such as text input and checkbox values.

```mermaid
flowchart TD
    ROUTES[Registered route definitions] --> SORT[Sort by page index]
    SORT --> REGISTERED[All registered pages]
    ORIENTATION[Current orientation] --> FILTER[Filter navigation routes]
    REGISTERED --> FILTER
    FILTER --> VISIBLE[Pages available in navigation]
    REGISTERED --> MOUNT[AppContent mounts stable keyed wrappers]
    MOUNT --> TREE[All page components stay mounted]
    TREE --> DISPLAY[Show active page and hide inactive pages]
    ACTIVEINDEX[In-memory active page index] --> FIND{Index still visible?}
    VISIBLE --> FIND
    FIND -- Yes --> ACTIVE[Resolve active page]
    FIND -- No --> FALLBACK[Choose first visible page]
    FALLBACK --> SYNC[Synchronize in-memory index]
    SYNC --> ACTIVE
    ACTIVE --> DISPLAY
    VISIBLE --> NAV[AppNav buttons]

    classDef route fill:#d9eafd,stroke:#2680c2,color:#102a43,stroke-width:1.5px;
    classDef decision fill:#fff2cc,stroke:#c08b00,color:#513b00,stroke-width:1.5px;
    classDef active fill:#e4f7e8,stroke:#2f855a,color:#17452b,stroke-width:1.5px;
    classDef persistent fill:#d8f3f0,stroke:#16877a,color:#123e3a,stroke-width:1.5px;
    classDef fallback fill:#ffe2e2,stroke:#c53030,color:#5b1a1a,stroke-width:1.5px;

    class ROUTES,SORT,ORIENTATION,FILTER,REGISTERED,VISIBLE,NAV route;
    class FIND decision;
    class ACTIVE,DISPLAY active;
    class MOUNT,TREE persistent;
    class FALLBACK,SYNC fallback;
```

## Implementation guidance

- Wrap the application with one `PageProvider`.
- Read all registered routes, visible navigation routes, orientation, and active page from `usePage()`.
- Use `registeredPages` for the kept-mounted page renderer and `pages` for orientation-aware navigation.
- Add visibility to route metadata through `PageDefinition.orientation`, not by conditionally constructing route arrays inside UI components.
- Keep at least one unfiltered route, such as Main, so a page is always available during rotation.
- Keep route indexes stable; filtering must not renumber routes.
