# 🛒 Smart Grocery List — Backend API

Backend API for the Smart Grocery List app app. Built with **Fastify** and **Prisma (SQLite)**. AI features using the **Claude API** are planned.

![Status](https://img.shields.io/badge/Status-In_Development-FFD60A?style=for-the-badge)

## 🛠 Tech Stack

- **Framework:** Fastify
- **Language:** TypeScript
- **Database:** SQLite (via Prisma ORM)
- **Auth:** JWT (`@fastify/jwt`) + Google OAuth *(implemented — not yet tested end-to-end)*
- **Testing:** Vitest (72 tests covering auth, users, lists, items, permissions and sharing)
- **Real-time:** Socket.io *(planned — shared lists)*
- **AI:** Claude API (`@anthropic-ai/sdk`) *(planned)*
- **API Docs:** Swagger (`@fastify/swagger` + `@fastify/swagger-ui`)
- **Architecture:** MVC (Model → Prisma / Controller → business logic / Route → endpoint definitions)

## 📁 Project Structure

```
src/
├── controllers/   # Request handling and business logic (auth, users, lists, items)
├── models/        # Prisma client
├── routes/        # Endpoint definitions per resource
├── middlewares/   # Auth guard
├── services/      # Google token verification, list access check
├── app.ts         # Fastify, CORS, JWT and Swagger setup
└── server.ts      # Entry point
test/              # Integration tests
prisma/            # Schema and migrations
```

## 🚀 Getting Started

### Prerequisites
- Node.js 20.19+, 22.12+ or 24+
- A Google OAuth Client ID (only for Google sign-in)

### Installation

```bash
npm install
```

### Environment Variables

Create a `.env` file:

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="a_long_random_string"          # required: the API refuses to start without it
JWT_EXPIRES_IN="7d"                        # optional, default 7d
CORS_ORIGIN="https://your-web-app.com"     # optional, comma-separated; unset allows any origin
GOOGLE_CLIENT_ID="your_google_client_id"   # optional
PORT=3000                                  # optional
```

See `.env.example`. Login, sign-up and joining by code are limited to 10 requests per minute per IP (disabled in tests).

### Database setup

```bash
npx prisma migrate dev
npx prisma generate
```

After any change to `schema.prisma`, run `npx prisma migrate dev` and `npx prisma generate` again and **restart the server**: `npm run dev` reloads on code changes, but not on a regenerated Prisma Client.

### Running the app

```bash
npm run dev                  # development, with reload
npm run build && npm start   # compiled
```

## 📖 API Documentation

Once running, Swagger docs are available at:

http://localhost:3000/api-docs

Routes are grouped by tag: **Auth**, **Users**, **Lists**, **Items**.

| Method | Route | Description |
|---|---|---|
| POST | `/users` | Sign up |
| POST | `/auth/login`, `/auth/google` | Sign in |
| GET | `/users/me` | Current user |
| PATCH, DELETE | `/users/:id` | Update or delete your own account |
| GET, POST | `/lists` | Your lists; create a list |
| GET, PATCH, DELETE | `/lists/:id` | Read (with items and members), rename, delete (owner only) |
| POST | `/lists/:listId/items` | Add an item |
| PATCH, DELETE | `/items/:id` | Update or delete an item |
| POST | `/lists/:id/invite` | Generate (or replace) the invite code — owner only |
| POST | `/lists/join` | Join a list with `{ "code": "ABC234" }` |
| DELETE | `/lists/:id/members/me` | Leave a list (not allowed for the owner) |
| DELETE | `/lists/:id/members/:userId` | Remove a member — owner only |
| GET | `/health` | Health check |

## 🔐 Authentication

Most routes require a Bearer token. List and item routes also require membership of the list: other users get `403`, and missing resources get `404`. Only the list's owner (its creator) can delete it; if an owner deletes their account, ownership passes to another member. To test in Swagger:

1. Log in via `POST /auth/login` (or `POST /auth/google`)
2. Copy the returned `access_token`
3. Click **Authorize** at the top of the Swagger page and paste the token
4. Protected routes will now work directly from the docs

## 🧪 Tests

Tests use the database set in `.env.test`. Create it before the first run:

```bash
npx dotenv -e .env.test -- prisma migrate deploy
npm test
```

## 📍 Roadmap

- [x] Project setup (Fastify + Prisma + SQLite)
- [x] Swagger integration, organized by tags
- [x] Authentication (email/password + JWT)
- [x] Google OAuth login *(implemented — not yet tested end-to-end)*
- [x] Lists & Items CRUD (authenticated)
- [x] Per-member permissions on lists and items, with an owner role
- [x] User deletion with related data (cascade delete)
- [x] Automated tests (Vitest)
- [x] Auth hardening (token expiry, required `JWT_SECRET`, rate limiting, configurable CORS)
- [ ] AI-powered quick add (free-text parsing via Claude API)
- [ ] Smart categorization
- [ ] Purchase history tracking
- [ ] Predictive re-purchase suggestions
- [x] Invite codes, joining, leaving and removing members
- [ ] Transfer list ownership
- [ ] Real-time shared lists (Socket.io)
- [ ] CI (GitHub Actions)
- [ ] Deployment (Railway/Render)

## 📄 License

MIT