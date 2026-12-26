// The first choice is also the default for existing owners and new installs.
export const PAST_MEETING_DAYS = [7, 30] as const;

export function hasEnded(booking: { end: number }, now = Date.now()) {
  return booking.end <= now;
}
