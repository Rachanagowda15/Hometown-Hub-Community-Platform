# Hometown Hub – Digital Community Platform

A responsive hometown community platform built with React, Vite, Node.js, Express and MongoDB. It supports city/village communities, community feeds, announcements, events, membership approvals, notifications, moderation and a platform administrator dashboard.

## Technology stack

- Frontend: React, Vite, JavaScript, CSS and Bootstrap
- Backend: Node.js and Express.js REST APIs
- Database: MongoDB with Mongoose
- Persistent post-image storage: MongoDB GridFS
- Deployment target: Vercel (monorepo configuration at the repository root)

## Run locally (Windows / VS Code)

### Prerequisites

- Node.js 22 LTS (the server package declares Node 22)
- npm
- A MongoDB database (MongoDB Atlas or a local MongoDB instance)

### 1. Configure MongoDB and secrets

1. Open the `server` folder.
2. Copy `.env.example` to a new file named `.env`.
3. Put your MongoDB connection string in `MONGODB_URI`.
4. Replace `JWT_SECRET` with a long, random secret. Do not commit or share `.env`.
5. Keep `CLIENT_ORIGIN=http://localhost:5173` for local development.

The project cannot connect to a database until you provide your own MongoDB URI and JWT secret. The original private `.env` file is intentionally not included in this ZIP.

### 2. Install dependencies

Open a VS Code terminal in the project root and run:

```powershell
cd server
npm install
cd ..\client
npm install
```

### 3. Start the backend

In terminal 1:

```powershell
cd server
npm run dev
```

The API runs at `http://localhost:5000`.

### 4. Start the frontend

In terminal 2:

```powershell
cd client
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). The Vite configuration proxies `/api` and `/uploads` to the Express backend.

## Create the first platform administrator

1. Register a normal user through the application.
2. In a terminal, run:

```powershell
cd server
npm run make-admin -- your-registered-email@example.com
```

3. Sign out and sign back in. The user's platform role is now `admin`.

There is no hardcoded demo admin account or password.

## Build check

```powershell
cd client
npm run build
```

## Deployment

The root `vercel.json` configures the Vite frontend and Express API for a Vercel monorepo deployment. Set `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_ORIGIN` in the Vercel project's Environment Variables. Deploy from the repository root. Use a MongoDB Atlas database reachable from Vercel. Post images uploaded after this version are stored in MongoDB GridFS rather than the server's temporary filesystem.

Before submitting a live deployment, test registration, login, admin access, image uploads, community approval, membership approval, events and report workflows against the deployed environment. Vercel deployment settings can vary by account and project configuration; a successful local build is not proof that a cloud deployment has succeeded.

## Main application features

- Account registration, login and hometown profile
- City and village community discovery, creation and approval
- Membership requests and moderator/admin review
- Community feeds with text and image posts, announcements, likes, comments and sharing
- Pinning and moderation/removal of posts and comments
- Community events with join/leave and capacity checks
- User notifications and read/unread state
- Community moderators and platform user/role management
- Abuse reporting and admin review/dispute status
- Admin dashboard KPIs, community taxonomy (categories/tags), and platform activity counts

## Scope note

The brief uses the terms “Pandit onboarding module” and “Sample Pandit Data”, but it does not define any Pandit-specific role, workflow, fields or acceptance criteria elsewhere. This implementation includes general user onboarding and community onboarding, which are defined by the platform's core scope. Confirm the wording with the mentor before claiming a separate Pandit-specific module.
