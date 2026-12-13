export const BELOW_FOLD_DEADLINE_MS = 250;

type Cleanup = () => void;
type Schedule = (callback: () => void) => Cleanup;

export function shouldDeferBelowFold(options: { mobile: boolean; prerendering: boolean; hash: string }) {
  return options.mobile && !options.prerendering && !options.hash;
}

/** Share one first-paint window across all lazy Home sections. */
export function createBelowFoldGate(ports: {
  shouldDefer: () => boolean;
  frame?: Schedule;
  deadline: Schedule;
  onIntent: Schedule;
}) {
  let settled = false;
  let committed = false;
  let framesStarted = false;
  let pending: Promise<void> | undefined;
  let resolvePending: (() => void) | undefined;
  let cancelFrame: Cleanup | undefined;
  let cancelDeadline: Cleanup | undefined;
  let removeIntent: Cleanup | undefined;

  const finish = () => {
    if (settled) return;
    settled = true;
    cancelFrame?.();
    cancelDeadline?.();
    removeIntent?.();
    resolvePending?.();
  };

  const startFrames = () => {
    const frame = ports.frame;
    if (!frame || !committed || !pending || framesStarted || settled) return;
    framesStarted = true;
    cancelFrame = frame(() => {
      if (settled) return;
      cancelFrame = frame(finish);
    });
  };

  return {
    /** Null means load synchronously; otherwise share the same pending Promise. */
    wait(): Promise<void> | null {
      if (settled) return null;
      if (pending) return pending;
      if (!ports.shouldDefer()) {
        finish();
        return null;
      }
      pending = new Promise<void>(resolve => { resolvePending = resolve; });
      removeIntent = ports.onIntent(finish);
      cancelDeadline = ports.deadline(finish);
      startFrames();
      return pending;
    },
    /** Call from shell layout effect so frames cannot begin before the commit. */
    afterCommit() {
      committed = true;
      startFrames();
    },
  };
}
