// Match time is independent of the number of fixed physics steps the host can afford.
export const WARN_AFTER = 3000;
export const ABORT_AFTER = 15000;

export function startClock(now, countdown, seconds) {
  return {
    startAt: now + countdown * 1000,
    endAt: now + (countdown + seconds) * 1000,
    lastFrame: now,
    hiddenAt: null,
    listenFrom: now + countdown * 1000,
  };
}

export function resumeClock(clock, now, host) {
  if (clock.hiddenAt === null) return;
  if (host) {
    // Only an explicit background pause stops the clock, never a slow rendered frame.
    const pause = Math.max(0, now - clock.hiddenAt);
    clock.startAt += pause;
    clock.endAt += pause;
  } else {
    // A suspended client needs a chance to receive a fresh packet after waking.
    clock.listenFrom = Math.max(clock.listenFrom, now);
  }
  clock.hiddenAt = null;
}

export function remainingSeconds(clock, now) {
  return Math.max(0, (clock.endAt - Math.max(now, clock.startAt)) / 1000);
}

export function silenceSeconds(clock, lastSnap, now) {
  const gap = now - Math.max(clock.listenFrom, lastSnap);
  return gap < WARN_AFTER ? null : Math.max(0, Math.ceil((ABORT_AFTER - gap) / 1000));
}
