export const isCollegeEmail = (email) =>
  typeof email === 'string' &&
  email.trim().toLowerCase().endsWith('@sode-edu.in');
