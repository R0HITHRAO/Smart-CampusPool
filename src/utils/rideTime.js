const MAX_TIMEOUT_MS = 2147483647;
const EXPIRATION_BUFFER_MS = 50;

/**
 * Converts a Firestore Timestamp, Date, or serialized timestamp object to epoch ms.
 */
export const getTimestampMs = (timestamp) => {
  if (!timestamp) return null;
  if (typeof timestamp.toDate === 'function') {
    const ms = timestamp.toDate().getTime();
    return Number.isFinite(ms) ? ms : null;
  }
  if (typeof timestamp.seconds === 'number') {
    const nanos = typeof timestamp.nanoseconds === 'number' ? timestamp.nanoseconds : 0;
    return timestamp.seconds * 1000 + Math.floor(nanos / 1e6);
  }
  const ms = new Date(timestamp).getTime();
  return Number.isFinite(ms) ? ms : null;
};

/**
 * Returns true when a ride's departure time has not yet passed.
 */
export const isRideUpcoming = (dateTime, nowMs = Date.now()) => {
  const rideMs = getTimestampMs(dateTime);
  return rideMs !== null && rideMs > nowMs;
};

/**
 * Returns milliseconds until the next ride in the list departs, or null if none remain upcoming.
 */
export const getNextRideExpirationDelayMs = (rides, nowMs = Date.now()) => {
  if (!Array.isArray(rides) || rides.length === 0) return null;
  let earliestMs = Infinity;
  for (const ride of rides) {
    const rideMs = getTimestampMs(ride?.dateTime);
    if (rideMs !== null && rideMs > nowMs && rideMs < earliestMs) {
      earliestMs = rideMs;
    }
  }
  if (!Number.isFinite(earliestMs)) return null;
  return Math.min(MAX_TIMEOUT_MS, Math.max(EXPIRATION_BUFFER_MS, earliestMs - nowMs + EXPIRATION_BUFFER_MS));
};
