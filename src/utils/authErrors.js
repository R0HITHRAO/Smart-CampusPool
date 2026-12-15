const AUTH_ERROR_MESSAGES = {
  'app/college-email-required': 'Please use your official college email ending in @sode-edu.in.',
  'app/email-not-verified':
    'Your college email is not verified yet. Check your inbox and spam/junk folder for the verification link, click it, then sign in again.',
  'auth/email-already-in-use': 'An account with this email already exists. Please sign in instead.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/weak-password': 'Password must be at least 6 characters long.',
  'auth/user-not-found': 'No account found with this email. Please register first.',
  'auth/wrong-password': 'Incorrect password. Please try again or reset your password.',
  'auth/invalid-credential': 'Invalid email or password. Please check your credentials and try again.',
  'auth/too-many-requests': 'Too many attempts. Please wait a moment before trying again.',
  'auth/network-request-failed':
    'Unable to reach Firebase Auth (network/firewall/ad-blocker issue). Check your connection or allow identitytoolkit.googleapis.com and retry.',
  'auth/user-disabled': 'This account has been disabled. Please contact support.',
};

export const getAuthErrorMessage = (err, fallback = 'Authentication failed. Please try again.') => {
  if (!err) return fallback;
  if (err.code && AUTH_ERROR_MESSAGES[err.code]) {
    return AUTH_ERROR_MESSAGES[err.code];
  }
  return fallback;
};
