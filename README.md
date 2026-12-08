# Smart CampusPool

A carpooling application for riders around Shri Madhwa Vadiraja Institute of Technology and Management.

## Features

- User authentication (sign-in lasts until the page is reloaded or closed)
- Verified accounts are restricted to `@sode-edu.in` college email addresses
- Offer rides with route visualization
- Find and book rides
- Real-time notifications
- Location-based search
- Recurring rides support

## Setup

1. Clone the repository:
```bash
git clone https://github.com/R0HITHRAO/Smart-CampusPool.git
cd Smart-CampusPool
```

2. Install dependencies:
```bash
npm ci
```

3. Create or choose a Firebase project, register a Web app, and enable Email/Password in Authentication. Add `localhost` to Authentication's authorized domains. For notifications, configure Web Push certificates in Firebase Cloud Messaging.

4. Copy `.env.example` to `.env` and replace the placeholders with your Firebase Web app configuration and Web Push VAPID key:
```
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id
VITE_FIREBASE_VAPID_KEY=your_vapid_key
```

5. Start the development server:
```bash
npm run dev
```

Registration sends an email verification link; only verified `@sode-edu.in` accounts can use the app. Create the default Firestore database and deploy the repository's Firestore rules to your project. The checked-in `.firebaserc` points to the repository owner's project, so specify your own project ID when deploying:
```bash
npx -y firebase-tools@latest deploy --only firestore:rules --project YOUR_PROJECT_ID
```

The app's build and dev commands require real Firebase settings in `.env`; they stop with an error if the example placeholders are still present. Do not commit `.env`.

## Build

To create a production build:
```bash
npm run build
```

## Technologies Used

- React
- Firebase (Authentication, Firestore, Cloud Messaging)
- Leaflet and OpenStreetMap
- Material-UI
- Vite