import { getTimestampMs } from './rideTime.js';

export const CANCELLATION_WINDOW_MINUTES = 5;
export const CANCELLATION_WINDOW_MS = CANCELLATION_WINDOW_MINUTES * 60 * 1000;

/**
 * Converts a Firestore Timestamp, Date, or serialized timestamp object to epoch ms.
 */
export const getCreatedAtMs = getTimestampMs;

/**
 * Returns remaining milliseconds inside the 5-minute cancellation window.
 */
export const getRemainingCancelMs = (createdAt, nowMs = Date.now()) => {
  const createdMs = getCreatedAtMs(createdAt);
  if (createdMs === null) return 0;
  return Math.max(0, createdMs + CANCELLATION_WINDOW_MS - nowMs);
};

/**
 * Formats remaining milliseconds as MM:SS.
 */
export const formatRemainingTime = (remainingMs) => {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};
