/**
 * Generates a 4-digit numeric pickup OTP string ("1000" - "9999").
 */
export const generatePickupOtp = () => {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const array = new Uint32Array(1);
    globalThis.crypto.getRandomValues(array);
    return String(1000 + (array[0] % 9000));
  }
  return String(Math.floor(1000 + Math.random() * 9000));
};
