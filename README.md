# 🛒 Smart Grocery List

A grocery list app with a React Native (Expo) client and a Fastify API. The goal is to add AI features on top: free-text parsing, purchase-based suggestions and complementary products.

![Status](https://img.shields.io/badge/Status-In_Development-FFD60A?style=for-the-badge)

## ✨ Features

### Available now
- Sign up, sign in (email and password) and sign out
- Create, open and delete shopping lists
- Add items with quantity, unit and category; check them off and delete them
- Per-member access control: only members of a list can read or change it

### Planned
- **Quick Add** — type "rice, 2 milk, beans" and AI splits and categorizes the items (the screen exists, the endpoint does not yet)
- **Smart Categorization**
- **Purchase History** and **Predictive Suggestions**
- **Complementary Item Suggestions**
- **Shared Lists** with real-time sync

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
JWT_SECRET="a_long_random_string"
# Optional, only for Google sign-in
GOOGLE_CLIENT_ID="your_google_client_id"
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

The backend has 43 integration tests, which use a separate database. Before the first run, create it:

```bash
cd backend
npx dotenv -e .env.test -- prisma migrate deploy
npm test
```

The mobile app has no automated tests yet. Type-check it with `npx tsc --noEmit`.

## ⚠️ Known Limitations
- Existing items and list names can't be edited in the app (the API supports both)
- Item quantity is a whole number
- Any member of a list can delete it; there is no owner role yet
- There is no way to invite members yet
- JWTs don't expire, and the API falls back to a default secret if `JWT_SECRET` is missing — **fix both before deploying**
- CORS accepts any origin
- The mobile app was verified on web; devices and emulators still need testing

## 📸 Screenshots / Demo

*(Coming soon)*

## 📍 Roadmap

### 🖥️ Backend
- [x] Fastify project setup
- [x] Database modeling with Prisma 7 and SQLite
- [x] JWT authentication
- [x] CRUD for users, lists and items
- [x] Per-member permissions on lists and items
- [x] Swagger API documentation
- [x] Integration tests with Vitest
- [ ] Google sign-in tested end to end
- [ ] Auth hardening (token expiry, required secret, rate limiting)
- [ ] AI Quick Add endpoint (Claude API)
- [ ] Purchase history (the `HistoryItem` table exists but nothing writes to it)
- [ ] Predictive and complementary suggestions
- [ ] List owner role and member invitations
- [ ] Real-time sync (Socket.io)
- [ ] CI (GitHub Actions)
- [ ] Deployment

### 📱 Mobile
- [x] Expo SDK 57 and Expo Router setup
- [x] API client with token storage (SecureStore, or localStorage on web)
- [x] Auth context and protected routes
- [x] Login, register and profile screens
- [x] Lists and items screens
- [ ] Edit items and rename lists
- [ ] AI Quick Add (screen ready, waiting for the API)
- [ ] Google sign-in
- [ ] Real-time sync

## 📄 License

This project is licensed under the MIT License.
