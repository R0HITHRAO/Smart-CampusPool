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
npm install
```

3. Copy `.env.example` to `.env` and add your Firebase configuration:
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

4. Start the development server:
```bash
npm run dev
```

In Firebase Authentication, enable the Email/Password provider. Registration sends an email verification link; only verified `@sode-edu.in` accounts can use the app. Deploy the repository's Firestore rules to the Firebase project so the same restriction is enforced for database access.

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