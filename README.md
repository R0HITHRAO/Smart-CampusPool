<div align="center">

# Smart CampusPool

**A campus carpooling platform built for students and staff of Shri Madhwa Vadiraja Institute of Technology and Management (SMVITM), Bantakal.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](https://smartcampuspool.netlify.app)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)

[Live App](https://smartcampuspool.netlify.app) · [Features](#key-features) · [Architecture](#project-structure) · [Local Setup](#local-setup) · [Deployment](#deployment)

</div>

---

## Overview

**Smart CampusPool** helps verified SMVITM commuters share daily rides, split fuel costs, and reduce solo vehicle congestion around campus. Every account, ride listing, booking, and cancellation rule is enforced both in the React client and server-side via Cloud Firestore Security Rules.

---

## Key Features

- **College-Verified Authentication**
  - Email/password sign-up, login, email verification, and password reset via Firebase Authentication.
  - Strictly scoped to verified `@sode-edu.in` email addresses across both client logic and Firestore Security Rules, with persistent sessions across reloads.
- **Offer Rides with Live Route Previews**
  - Publish one-time or recurring weekly commutes with seat count, per-seat fare, and vehicle details.
  - Real-time driving route preview powered by Leaflet and OSRM.
- **Radius-Based Ride Matching & Atomic Booking**
  - Searches active rides within a **2 km** pickup and drop-off radius (using Haversine distance matching) with optional date filtering backed by a composite Firestore index.
  - Bookings run inside Cloud Firestore transactions (`runTransaction`) to prevent overbooking and keep seat availability consistent.
- **In-Region Location Autocomplete**
  - 300 ms debounced search constrained to the SMVITM campus region (`DEFAULT_LOCATION_BOUNDS`), combining campus shortcuts with live **Photon** results and automatic **OpenStreetMap Nominatim** fallback.
- **5-Minute Cancellation Policy & Live Countdown**
  - Both drivers (offered rides) and passengers (booked seats) have a **5-minute** window from creation (`serverTimestamp()`) to cancel in **My Rides**.
  - Displays a live `MM:SS` countdown timer and automatically locks cancellation after 5 minutes in both the UI and Firestore Security Rules (`request.time <= createdAt + duration.value(5, 'm')`).
- **Pickup OTP Verification**
  - Every booking generates a 4-digit pickup OTP stored in a passenger-private subcollection (`bookings/{bookingId}/secret/otp`).
  - Passengers share their OTP with the driver at pickup; drivers verify it directly in **My Rides** against Firestore Security Rules before continuing the ride.
- **Light & Dark Mode + Browser Notifications**
  - Persistent light/dark theme toggle with adapted map tiles, route-level code splitting for fast initial loads, and optional browser booking alerts.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, React Router v6, Material-UI (MUI v5 & MUI X Date Pickers) |
| **Maps & Routing** | Leaflet, React-Leaflet, OpenStreetMap Tiles, Photon, Nominatim, OSRM |
| **Backend & Auth** | Firebase Authentication, Cloud Firestore, Firestore Security Rules & Indexes |
| **Build & Tooling** | Vite 5 (route-level code splitting & manual vendor chunks), ESLint 8 |
| **Hosting** | Netlify (`netlify.toml` SPA configuration) & Firebase Hosting (`firebase.json`) |

---

## Project Structure

```text
SmartCarpooling/
├── public/                     # Static assets & Firebase messaging service worker
├── scripts/
│   ├── download-map-assets.js  # Downloads Leaflet marker assets on postinstall
│   └── generate-sw-config.js   # Validates env vars & builds SW Firebase config
├── src/
│   ├── config/firebase.js      # Firebase app, Auth, and Firestore initialization
│   ├── contexts/               # AuthContext & ThemeContext (light/dark mode)
│   ├── hooks/                  # useLocationSearch (debounced geocoding hook)
│   ├── pages/                  # Home, FindRide, OfferRide, MyRides, Profile, Login, Register
│   ├── components/             # Navbar & Footer
│   └── utils/                  # maps, cancellationWindow, collegeEmail, authErrors, notifications
├── firestore.rules             # Server-side auth, atomic tx & 5-min cancellation rules
├── firestore.indexes.json      # Composite index for active rides + date queries
├── netlify.toml                # Netlify build, publish directory & SPA rewrite config
└── firebase.json               # Firebase Hosting & Firestore configuration
```

---

## Security & Data Integrity

Cloud Firestore access is governed by [firestore.rules](firestore.rules):
- **College Domain Gate:** All reads and writes require an authenticated user with a verified `@sode-edu.in` email (`request.auth.token.email_verified == true`).
- **Atomic Seat Accounting:** Ride seat decrements and restores are validated cross-document via `get()` / `getAfter()` so seats cannot be manipulated outside valid booking or cancellation transactions.
- **Server-Time Cancellation Window:** `createdAt` must equal `request.time` on creation, and cancellations are rejected server-side once `request.time > createdAt + 5m`.
- **Owner-Scoped Profiles:** `users/{userId}` documents are readable and writable only by the owning user.

---

## Local Setup

### Prerequisites
- Node.js 18+ and npm
- A Firebase project with **Email/Password Authentication** and **Cloud Firestore** enabled

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/R0HITHRAO/Smart-CampusPool.git
   cd Smart-CampusPool
   ```

2. **Install dependencies:**
   ```bash
   npm ci
   ```
   *(Automatically runs `scripts/download-map-assets.js` via `postinstall`.)*

3. **Configure environment variables:**
   Copy `.env.example` to `.env` and replace the placeholders with your Firebase Web App credentials:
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
   > **Note:** Never commit `.env`. `npm run dev` and `npm run build` validate that all 8 `VITE_FIREBASE_*` keys are present and not placeholders.

4. **Deploy Firestore rules & indexes to your Firebase project:**
   ```bash
   npx -y firebase-tools@latest deploy --only firestore --project YOUR_PROJECT_ID
   ```

5. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser. Ensure `localhost` is added under **Firebase Console → Authentication → Settings → Authorized domains**.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Generates service worker config and starts Vite dev server on port `3000` |
| `npm run lint` | Runs ESLint across `src/` with `--max-warnings 0` |
| `npm run build` | Validates env config and builds optimized production assets to `dist/` |
| `npm run preview` | Serves the production `dist/` build locally for verification |

---

## Deployment

### Netlify (Recommended — pre-configured via `netlify.toml`)
1. Import `R0HITHRAO/Smart-CampusPool` (`main` branch) in Netlify.
2. Netlify automatically reads [netlify.toml](netlify.toml) (`npm run build`, publish directory `dist`, and `/* -> /index.html 200` SPA routing).
3. Add all 8 `VITE_FIREBASE_*` variables under **Site configuration → Environment variables**.
4. After deployment, add your `*.netlify.app` hostname under **Firebase Console → Authentication → Settings → Authorized domains**.

### Firebase Hosting
```bash
npm run build
npx -y firebase-tools@latest deploy --only hosting
```
