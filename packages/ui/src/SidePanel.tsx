import type { JSX } from "@solidjs/web";

import CloseButton from "./CloseButton";

interface SidePanelProps {
  readonly label: string;
  readonly header: JSX.Element;
  readonly onClose: () => void;
  readonly children: JSX.Element;
}

export default function SidePanel(props: SidePanelProps) {
  return (
    <aside
      aria-label={props.label}
      class="z-10 flex shrink-0 flex-col border-line bg-surface shadow-(--floating) motion-safe:animate-panel-in max-md:fixed max-md:inset-0 max-md:z-40 md:relative md:w-[clamp(24rem,42%,44rem)] md:border-l"
    >
      <div class="flex shrink-0 items-center gap-3 border-b border-line bg-subtle px-4 py-2.5 max-md:pt-[max(0.625rem,env(safe-area-inset-top))]">
        {props.header}
        <span class="flex-1" />
        <CloseButton onClose={props.onClose} />
      </div>
      <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {props.children}
      </div>
    </aside>
  );
}
