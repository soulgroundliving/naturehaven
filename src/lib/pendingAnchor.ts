export type AnchorStatus = 'waiting' | 'aligned' | 'unavailable' | 'cancelled';

/** One bounded request; browser adapters supply observers, frames and scrolling. */
export function startAnchorRequest(ports: {
  readDestination: () => number | null;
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
    ports.status('cancelled');
  };
  const check = () => {
    if (stopped) return false;
    const destination = ports.readDestination();
    if (destination === null || !Number.isFinite(destination)) {
      ports.status('waiting');
      return false;
    }
    if (lastDestination === null || Math.abs(lastDestination - destination) > 1) {
      ports.scroll(destination);
      lastDestination = destination;
    }
    ports.status('aligned');
    return true;
  };
  cleanups.push(ports.observe(() => {
    if (stopped || cancelFrame) return;
    cancelFrame = ports.frame(() => { cancelFrame = null; check(); });
  }));
  cleanups.push(ports.onIntent(cancel));
  cleanups.push(ports.deadline(() => {
    const aligned = check();
    if (finish()) ports.status(aligned ? 'aligned' : 'unavailable');
  }));
  check();
  return cancel;
}
