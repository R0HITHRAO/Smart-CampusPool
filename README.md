# Smart CampusPool

A campus carpooling web application for riders around **Shri Madhwa Vadiraja Institute of Technology and Management (SMVITM)**, Bantakal.

## Features

- **College-Verified Authentication:** Email/password registration, email verification, password reset, and persistent login sessions restricted to verified `@sode-edu.in` accounts (enforced in both the UI and Firestore Security Rules).
- **Offer Rides:** Publish one-time or recurring rides with seat count, per-seat fare, vehicle details, and live Leaflet + OSRM driving route previews.
- **Find & Book Rides:** Search active rides within a 2 km pickup/drop-off radius with optional date filtering and atomic Firestore transactions to keep seat counts consistent.
- **In-Region Location Autocomplete:** Debounced search across landmarks, roads, and towns within the SMVITM campus region (`DEFAULT_LOCATION_BOUNDS`) using Photon with automatic OpenStreetMap Nominatim fallback.
- **5-Minute Cancellation Window:** Both drivers (offered rides) and passengers (booked seats) see a live `MM:SS` countdown timer in **My Rides** and can cancel within 5 minutes of creation; cancellations are locked after 5 minutes in both the UI and Firestore rules.
- **Light & Dark Theme:** Theme switcher persisted in `localStorage` with adapted map tiles and transitions.
- **Browser Notifications:** Optional browser notifications upon booking confirmation.

## Setup

1. Clone the repository:
```bash
git clone https://github.com/R0HITHRAO/Smart-CampusPool.git
cd Smart-CampusPool
```

2. Install dependencies (automatically downloads local Leaflet marker assets via `postinstall`):
```bash
npm ci
```

3. Configure Firebase:
   - Create or select a Firebase project and register a Web app.
   - In **Authentication → Sign-in method**, enable **Email/Password**.
   - In **Authentication → Settings → Authorized domains**, ensure `localhost` (and your production domain) are listed.
   - Create the default **Cloud Firestore** database.

4. Copy `.env.example` to `.env` and fill in your Firebase Web app configuration and Web Push VAPID key:
```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id
VITE_FIREBASE_VAPID_KEY=your_vapid_key
```

> Do not commit `.env`. The `dev` and `build` scripts run `scripts/generate-sw-config.js` and stop with an error if any required `VITE_FIREBASE_*` variable is missing or still set to a placeholder.

5. Deploy Firestore security rules and composite indexes (required for date-filtered ride searches):
```bash
npx -y firebase-tools@latest deploy --only firestore --project YOUR_PROJECT_ID
```

6. Start the development server:
```bash
npm run dev
```

## Available Scripts

- `npm run dev` — generates `public/firebase-messaging-sw-config.js` and starts Vite on port `3000`
- `npm run lint` — runs ESLint (`--max-warnings 0`) across `src/`
- `npm run build` — generates the service worker config and builds the production bundle into `dist/`
- `npm run preview` — previews the built `dist/` bundle locally

## Deployment

### Netlify (pre-configured via `netlify.toml`)
1. Import `R0HITHRAO/Smart-CampusPool` (`main` branch) in Netlify (`netlify.toml` sets `npm run build`, publish directory `dist`, and the `/* -> /index.html 200` SPA rewrite).
2. Add the 8 `VITE_FIREBASE_*` environment variables in **Site configuration → Environment variables**.
3. Deploy and add your `*.netlify.app` hostname under **Firebase Console → Authentication → Settings → Authorized domains**.

### Firebase Hosting
```bash
npm run build
npx -y firebase-tools@latest deploy --only hosting
```

## Technologies Used

- React 18 & React Router
- Material-UI (MUI v5 & MUI X Date Pickers)
- Firebase (Authentication & Cloud Firestore)
- Leaflet, React-Leaflet, OpenStreetMap, Photon, Nominatim, and OSRM
- Vite
