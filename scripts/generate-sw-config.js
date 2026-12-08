import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { config } from 'dotenv';
import { writeFileSync } from 'fs';

// Initialize dotenv
config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const requiredKeys = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_FIREBASE_MEASUREMENT_ID',
  'VITE_FIREBASE_VAPID_KEY'
];
const missingKeys = requiredKeys.filter((key) => {
  const value = process.env[key]?.trim();
  return !value || /^your_/i.test(value);
});

if (missingKeys.length > 0) {
  console.error(
    `Missing Firebase settings: ${missingKeys.join(', ')}. ` +
      'Copy .env.example to .env and replace the placeholders with your Firebase web app settings.'
  );
  process.exit(1);
}

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
  measurementId: process.env.VITE_FIREBASE_MEASUREMENT_ID
};

const swConfig = `// This file is auto-generated. Do not edit directly.
const firebaseConfig = ${JSON.stringify(firebaseConfig, null, 2)};

firebase.initializeApp(firebaseConfig);
firebase.messaging().getToken({
  vapidKey: ${JSON.stringify(process.env.VITE_FIREBASE_VAPID_KEY)}
});
`;

const swPath = join(__dirname, '../public/firebase-messaging-sw-config.js');
writeFileSync(swPath, swConfig);
console.log('Service worker config generated successfully!'); 