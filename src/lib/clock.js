export function createClock(startMs = Date.now()) {
  let nowMs = startMs;
  return {
    now: () => new Date(nowMs),
    nowMs: () => nowMs,
    advance: (ms) => { nowMs += ms; return new Date(nowMs); },
    set: (value) => { nowMs = new Date(value).getTime(); return new Date(nowMs); },
  };
}
export const systemClock = { now: () => new Date(), nowMs: () => Date.now() };
