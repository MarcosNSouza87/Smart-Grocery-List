# 🛒 Smart Grocery List

A grocery list app with a React Native (Expo) client and a Fastify API. The goal is to add AI features on top: free-text parsing, purchase-based suggestions and complementary products.

![Status](https://img.shields.io/badge/Status-In_Development-FFD60A?style=for-the-badge)

## ✨ Features

### Available now
- Sign up, sign in (email and password) and sign out
- Create, open, rename and delete shopping lists
- Add, edit, check off and delete items (quantity, unit and category)
- Per-member access control: only members of a list can read or change it, and only its owner can delete it
- **Shared lists:** the owner generates a short invite code (valid for 7 days) and shares it; whoever enters it becomes a member, and the owner sees who joined. Owners can remove members and members can leave. The list refreshes every few seconds

### Planned
- **Quick Add** — type "rice, 2 milk, beans" and AI splits and categorizes the items (the screen exists, the endpoint does not yet)
- **Smart Categorization**
- **Purchase History** and **Predictive Suggestions**
- **Complementary Item Suggestions**
- **Real-time sync** for shared lists (today they refresh by polling)

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Mobile | React Native, Expo SDK 57, Expo Router, TypeScript |
| Backend | Node.js, Fastify, TypeScript |
| Database | SQLite via Prisma 7 |
| Auth | JWT (`@fastify/jwt`); Google sign-in on the API only |
| Tests | Vitest |
| Planned | Claude API, Socket.io |

## 🏗 Architecture

```
Mobile (Expo)  →  REST API (Fastify)  →  SQLite (Prisma)
```

```
backend/   API, database schema and tests (see backend/README.md)
mobile/    Expo app (src/app holds the routes)
```

## 🚀 Getting Started

### Prerequisites
- Node.js 20.19.4+, 22.13+ or 24.3+
- For a phone: the Expo Go app (compatible with SDK 57) or an emulator

### 1. Backend

```bash
git clone https://github.com/MarcosNSouza87/smart-grocery-list.git
cd smart-grocery-list/backend
npm install
```

Create `backend/.env`:

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="a_long_random_string"   # required: the API refuses to start without it
# Optional
JWT_EXPIRES_IN="7d"
CORS_ORIGIN="https://your-web-app.com"   # unset allows any origin (development)
GOOGLE_CLIENT_ID="your_google_client_id"   # Google sign-in
```

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Then set up the database and start the API:

```bash
npx prisma migrate dev
npx prisma generate
npm run dev
```

The API runs at `http://localhost:3000`, with Swagger at `http://localhost:3000/api-docs`.

### 2. Mobile

In another terminal:

```bash
cd mobile
npm install
npx expo start          # press w for web
```

The app calls `http://localhost:3000` by default. On a physical device, `localhost` is the device itself, so use your computer's network IP:

```bash
EXPO_PUBLIC_API_URL=http://192.168.0.10:3000 npx expo start
```

The Android emulator reaches your computer at `http://10.0.2.2:3000`.

## 🧪 Testing

The backend has 72 integration tests, which use a separate database. Before the first run, create it:

```bash
cd backend
npx dotenv -e .env.test -- prisma migrate deploy
npm test
```

The mobile app has no automated tests yet. Type-check it with `npx tsc --noEmit`.

## 🏁 What's Left to Ship

### MVP (needed to call it finished)
1. **Merge `dev-mobile` (and `dev-backend`) into `main`**
2. **AI Quick Add**: build the Claude API endpoint on the backend and connect it to the existing mobile screen (`mobile/src/app/(app)/lists/quick-add.tsx`)
3. **Test on real devices and emulators** (iOS and Android); so far only web was verified
4. **CI** with GitHub Actions: backend tests and mobile type-check
5. **Deploy the backend**: choose a host, move from SQLite to Postgres if needed, set `trustProxy`, `CORS_ORIGIN` and `JWT_SECRET`
6. **Fill in Screenshots / Demo** in this README

### Phase 2 (after the MVP)
- Purchase history: write to `HistoryItem` when items are checked off or a list is completed
- Smart categorization of items
- Predictive and complementary suggestions (depend on the history)
- Real-time sync with Socket.io, replacing the 8-second polling
- Google sign-in: test it end to end on the API and add it to the mobile app
- Transfer list ownership, so an owner can leave a list
- Keep the invite code when a link is opened while signed out
- Decimal quantities (e.g. 0.5 kg)
- Refresh tokens
- Automated tests for the mobile app

## ⚠️ Known Limitations
- Item quantity is a whole number
- Shared lists update by polling every 8 seconds, not instantly
- An invite link opened while signed out loses its code after login (typing the code always works)
- The owner can't leave a list or hand it over to another member
- Rate limits are per IP and kept in memory; behind a proxy, enable Fastify's `trustProxy` when deploying
- Expired sessions send the user back to the login screen, but there is no refresh token
- The mobile app was verified on web; devices and emulators still need testing

## 📸 Screenshots / Demo

*(Coming soon)*

## 📍 Roadmap

### 🖥️ Backend
- [x] Fastify project setup
- [x] Database modeling with Prisma 7 and SQLite
- [x] JWT authentication
- [x] CRUD for users, lists and items
- [x] Per-member permissions on lists and items, with an owner role
- [x] Swagger API documentation
- [x] Integration tests with Vitest
- [ ] Google sign-in tested end to end
- [x] Auth hardening: required `JWT_SECRET`, token expiry, rate limiting and configurable CORS
- [ ] AI Quick Add endpoint (Claude API)
- [ ] Purchase history (the `HistoryItem` table exists but nothing writes to it)
- [ ] Predictive and complementary suggestions
- [x] Invite codes, joining, leaving and removing members
- [ ] Transfer list ownership
- [ ] Real-time sync (Socket.io), replacing polling
- [ ] CI (GitHub Actions)
- [ ] Deployment (host, Postgres, `trustProxy`)
- [ ] Decimal item quantities
- [ ] Refresh tokens
- [ ] Merge `dev-backend` into `main`

### 📱 Mobile
- [x] Expo SDK 57 and Expo Router setup
- [x] API client with token storage (SecureStore, or localStorage on web)
- [x] Auth context and protected routes
- [x] Login, register and profile screens
- [x] Lists and items screens, including editing items and renaming lists
- [x] Sharing: invite code, join screen, member list and join notice
- [ ] AI Quick Add (screen ready, waiting for the API)
- [ ] Google sign-in
- [ ] Real-time sync
- [ ] Keep the invite code when a link is opened while signed out
- [ ] Automated tests
- [ ] Test on real devices and emulators
- [ ] Screenshots / demo
- [ ] Merge `dev-mobile` into `main`

## 📄 License

This project is licensed under the MIT License.
