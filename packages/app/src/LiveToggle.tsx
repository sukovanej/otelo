import { Toggle } from "@otelo/ui";

import { LIVE_RELOAD_MS } from "./fetch";

interface LiveToggleProps {
  readonly live: boolean;
  readonly until: string;
  readonly onChange: (live: boolean) => void;
}

export default function LiveToggle(props: LiveToggleProps) {
  return (
    <Toggle
      pressed={props.live}
      disabled={props.until !== ""}
      onChange={(pressed) => props.onChange(pressed)}
      title={
        props.until === ""
          ? `Reload every ${LIVE_RELOAD_MS / 1000} s`
          : "Live needs a range that ends now"
      }
    >
      Live
    </Toggle>
  );
}
