import { type SearchParams, useLocation, useNavigate, useSearchParams } from "@solidjs/router";
import { type Accessor, createEffect, createSignal, snapshot, untrack } from "solid-js";

const OPEN_PANEL_PARAM = "1";

export interface PanelState<T> {
  readonly item: Accessor<T | undefined>;
  readonly openPanel: (item: T) => void;
  readonly closePanel: () => void;
}

interface PanelSearchParams extends SearchParams {
  readonly panel?: string;
}

// Opening the panel pushes an entry onto the history, so Back closes it, as a
// phone user expects of a panel that fills the screen.
export function createPanelState<T extends object>(): PanelState<T> {
  const [params, setParams] = useSearchParams<PanelSearchParams>();
  const location = useLocation();
  const navigate = useNavigate();
  const [item, setItem] = createSignal<T>();
  let pushingEntry = false;
  let pushedSearch: string | undefined;

  createEffect(
    () => [params.panel, location.search] as const,
    ([panel, search]) => {
      if (panel !== OPEN_PANEL_PARAM) {
        pushingEntry = false;
        pushedSearch = undefined;
        setItem(undefined);
      } else if (pushingEntry) {
        pushingEntry = false;
        pushedSearch = search;
      } else if (untrack(item) === undefined) {
        setParams({ panel: undefined }, { replace: true });
      }
    },
  );

  return {
    item,
    openPanel: (opened) => {
      setItem(() => snapshot(opened));
      if (params.panel === OPEN_PANEL_PARAM) return;
      pushingEntry = true;
      setParams({ panel: OPEN_PANEL_PARAM });
    },
    closePanel: () => {
      if (pushedSearch !== undefined && location.search === pushedSearch) {
        navigate(-1);
        return;
      }
      pushedSearch = undefined;
      setItem(undefined);
      if (params.panel !== undefined) setParams({ panel: undefined }, { replace: true });
    },
  };
}
