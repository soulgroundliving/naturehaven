export type AnchorStatus = 'waiting' | 'aligned' | 'unavailable' | 'cancelled';

/** One bounded request; browser adapters supply observers, frames and scrolling. */
export function startAnchorRequest(ports: {
  readDestination: () => number | null;
  readPosition: () => number;
  scroll: (destination: number) => void;
  cancelScroll: () => void;
  observe: (changed: () => void) => () => void;
  onIntent: (cancel: () => void) => () => void;
  frame: (callback: () => void) => () => void;
  deadline: (callback: () => void) => () => void;
  status: (status: AnchorStatus) => void;
}): () => void {
  let stopped = false;
  let lastDestination: number | null = null;
  let cancelFrame: (() => void) | null = null;
  let lastStatus: AnchorStatus | null = null;
  const report = (status: AnchorStatus) => {
    if (lastStatus === status) return;
    lastStatus = status;
    ports.status(status);
  };
  const cleanups: Array<() => void> = [];
  const finish = () => {
    if (stopped) return false;
    stopped = true;
    cancelFrame?.();
    cleanups.forEach(cleanup => cleanup());
    return true;
  };
  const cancel = () => {
    if (!finish()) return;
    if (lastDestination !== null) ports.cancelScroll();
    report('cancelled');
  };
  const scheduleCheck = () => {
    if (stopped || cancelFrame) return;
    cancelFrame = ports.frame(() => { cancelFrame = null; check(); });
  };
  const check = (keepChecking = true) => {
    if (stopped) return false;
    const destination = ports.readDestination();
    if (destination === null || !Number.isFinite(destination)) {
      report('waiting');
      return false;
    }
    if (lastDestination === null || Math.abs(lastDestination - destination) > 1) {
      ports.scroll(destination);
      lastDestination = destination;
    }
    const aligned = Math.abs(ports.readPosition() - destination) <= 2;
    report(aligned ? 'aligned' : 'waiting');
    if (!aligned && keepChecking) scheduleCheck();
    return aligned;
  };
  cleanups.push(ports.observe(scheduleCheck));
  cleanups.push(ports.onIntent(cancel));
  cleanups.push(ports.deadline(() => {
    const aligned = check(false);
    if (!finish()) return;
    if (!aligned && lastDestination !== null) ports.cancelScroll();
    report(aligned ? 'aligned' : 'unavailable');
  }));
  check();
  return cancel;
}
