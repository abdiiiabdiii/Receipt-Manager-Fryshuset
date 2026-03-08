# Fryshuset Staff - replit.md

## Overview

Fryshuset Staff is a mobile-first receipt management application built for staff at Fryshuset. It allows employees to photograph and submit receipts, categorize them by activity ("verksamhet") and person, track approval status, and view spending reports broken down by category, person, or month.

The app is a React Native (Expo) application with file-based routing via Expo Router. It has a companion Express.js backend server. Currently, receipt data is stored locally on-device using AsyncStorage, though the backend infrastructure (PostgreSQL via Drizzle ORM) is in place for future server-side persistence. The UI is Swedish-language throughout.

---

## User Preferences

Preferred communication style: Simple, everyday language.

---

## System Architecture

### Frontend (React Native / Expo)

- **Framework**: Expo SDK ~54 with React Native 0.81 and React 19
- **Routing**: Expo Router v6 with file-based routing. The `app/` directory contains all screens. Tab navigation lives under `app/(tabs)/`.
- **Key Screens**:
  - `(tabs)/index.tsx` – Home dashboard showing recent receipts
  - `(tabs)/receipts.tsx` – Full receipt list with search, filter, sort
  - `(tabs)/reports.tsx` – Spending reports by verksamhet, person, or month with bar charts
  - `(tabs)/settings.tsx` – App settings, admin toggle, data management
  - `add-receipt.tsx` – Modal for adding a new receipt with photo, amount, store, verksamhet, and person
  - `receipt-detail.tsx` – Receipt detail view with status management
- **State Management**: React Context (`ReceiptContext` in `lib/receipt-context.tsx`) handles all receipt CRUD, with persistence via AsyncStorage. TanStack React Query (`@tanstack/react-query`) is set up for future server-side data fetching.
- **Data Storage (Client)**: `@react-native-async-storage/async-storage` stores receipts locally under the key `@fryshuset_receipts`. IDs are generated with `expo-crypto`.
- **Styling**: Custom StyleSheet-based styling with a red primary color (`#E53935`). Constants in `constants/colors.ts`. Inter font via `@expo-google-fonts/inter`.
- **Tab Bar**: Adaptive — uses `expo-glass-effect`'s Liquid Glass on supported iOS, falls back to a classic BlurView tab bar elsewhere.
- **Image Handling**: `expo-image-picker` for selecting/capturing receipt photos; `expo-image` for display.
- **Haptics**: `expo-haptics` for tactile feedback on interactions.

### Backend (Express.js)

- **Server**: Express 5 in `server/index.ts`
- **Routes**: Registered via `server/routes.ts` — currently has no application routes defined (placeholder only)
- **CORS**: Dynamic CORS handling based on Replit environment variables (`REPLIT_DEV_DOMAIN`, `REPLIT_DOMAINS`) and localhost for development
- **Storage Layer**: `server/storage.ts` defines an `IStorage` interface and a `MemStorage` in-memory implementation. No database queries are wired up yet.

### Database

- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema**: `shared/schema.ts` defines a `users` table with `id`, `username`, and `password` columns. Schema uses `drizzle-zod` for validation types.
- **Migrations**: Output to `./migrations/` directory; config in `drizzle.config.ts`
- **Status**: Database schema exists but is not actively used — the app currently runs fully on client-side AsyncStorage. The `DATABASE_URL` environment variable must be set when the DB is provisioned.

### Data Model (Client-Side Receipt)

```typescript
interface Receipt {
  id: string;           // UUID via expo-crypto
  imageUri: string;     // Local file URI
  amount: number;
  store: string;
  verksamhet: string;   // Activity category (e.g., "Fredagsboll", "FoodFactory")
  person: string;       // Staff member name
  comment: string;
  date: string;         // ISO timestamp
  status: "pending" | "approved" | "archived";
}
```

### Build & Deployment

- **Dev mode**: `expo:dev` script runs Expo with Replit domain proxying
- **Production build**: `scripts/build.js` handles static bundle generation via Metro, then the Express server serves the built assets
- **Server build**: ESBuild bundles `server/index.ts` to `server_dist/`
- **Replit integration**: `REPLIT_DEV_DOMAIN` and `REPLIT_INTERNAL_APP_DOMAIN` are used throughout for URL construction in both dev and production

---

## External Dependencies

### Expo Ecosystem
- `expo` (~54) — core SDK
- `expo-router` (~6) — file-based navigation
- `expo-camera`, `expo-image-picker` — receipt photo capture
- `expo-image` — optimized image display
- `expo-crypto` — UUID generation
- `expo-haptics` — tactile feedback
- `expo-blur`, `expo-glass-effect`, `expo-linear-gradient` — visual effects
- `expo-font`, `@expo-google-fonts/inter` — typography
- `expo-location` — installed but not actively used in visible code
- `expo-splash-screen` — splash screen management
- `expo-web-browser` — web browser integration

### React Native Libraries
- `react-native-gesture-handler` — gesture support
- `react-native-reanimated` (~4) — animations
- `react-native-safe-area-context` — safe area insets
- `react-native-screens` — native screen management
- `react-native-keyboard-controller` — keyboard-aware scroll views
- `react-native-svg` — SVG rendering

### Data & Networking
- `@tanstack/react-query` (v5) — server state management (set up, not yet actively used)
- `@react-native-async-storage/async-storage` — local persistence
- `drizzle-orm` + `drizzle-zod` — ORM and schema validation
- `pg` — PostgreSQL client
- `express` (v5) — backend API server
- `http-proxy-middleware` — proxy support

### UI & Utilities
- `@expo/vector-icons` (Ionicons, Feather) — icon sets
- `zod` — schema validation
- `@ungap/structured-clone`, `@stardazed/streams-text-encoding` — polyfills