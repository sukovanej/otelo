import {
  type DiagnosticCode,
  type DiagnosticEvent,
  type DiagnosticsArtifact,
  expectNoDiagnostics,
  expectNoSilentHolds,
} from "@solidjs/diagnostics";

// These measure time on the clock, so a busy machine trips them on code that is right.
// Whether a hold was acknowledged does not depend on the clock, so expectNoSilentHolds
// checks every hold, however short.
const CLOCK_BOUND_CODES: DiagnosticCode[] = [
  "HOT_SCOPE_TIME",
  "HOT_SCOPE_RERUNS",
  "WASTED_RECOMPUTE",
  "LONG_HOLD",
  "SILENT_HOLD",
  "ABANDONED_FLIGHTS",
  "FALLBACK_FLASH",
];

export function expectNoReactivityMistakes(artifact: DiagnosticsArtifact): void {
  const diagnostics = artifact.diagnostics.filter((event) => !isQueryKeyRelay(event));
  expectNoDiagnostics({ ...artifact, diagnostics }, { allow: CLOCK_BOUND_CODES });
  expectNoSilentHolds(artifact);
}

// solid-query relays a key change to its observer from a render effect, which tears one frame
// when the readers of the key show an answer meanwhile: TanStack/query#11903. The compiler
// names each signal of ours after its variable, so only one of a library is called "signal".
function isQueryKeyRelay(event: DiagnosticEvent): boolean {
  return (
    event.code === "EFFECT_RELAY_TEAR" &&
    event.data?.["relay"] === "effect" &&
    event.data["wrote"] === "signal"
  );
}
