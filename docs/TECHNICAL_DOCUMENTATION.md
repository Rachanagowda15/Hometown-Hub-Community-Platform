# Technical Documentation – Hometown Hub

## Architecture

The application is a two-part web application:

1. React + Vite client renders the responsive user, community, event, notification and administrator pages.
2. Express REST API handles authentication, authorisation, validation, business rules, database access and image delivery.
3. MongoDB stores application entities through Mongoose. MongoDB GridFS stores newly uploaded post images so image data is not tied to a serverless instance's temporary disk.

## Directory structure

```text
hometown-hub/
  client/
    src/pages/          React pages
    src/components/     Shared UI components
    vite.config.js      Local API proxy
  server/
    config/db.js        MongoDB connection
    controllers/        API business logic
    middleware/         Authentication, role checks, uploads
    models/             Mongoose schemas
    routes/             REST API routes
    utils/              Notification and GridFS helpers
    .env.example        Environment template
  docs/                 PRD and technical documentation
  vercel.json           Deployment routing/build configuration
```

## Database models

- `User`: identity, email, password hash, hometown, profile, role, active state and last activity.
- `Community`: name, city/village location, description, category, tags, rules, creator, moderators and approval state.
- `Membership`: user/community relationship and pending/approved/rejected state.
- `Post`: text, images, type, likes, comments/shares counters, pinned and moderation state.
- `Comment`: post, author, text and moderation state.
- `Event`: community, date/time, location, capacity and participants.
- `Notification`: recipient, type, message and read state.
- `Report`: target, reason, description, review status and resolution note.

## Authentication and access control

Registration hashes passwords using bcrypt. Login returns a signed JWT. Protected routes verify the bearer token and load the active user. Admin routes require the platform `admin` role. Community-management actions check whether the user is an administrator or an assigned community moderator. The `.env` file is never committed.

## Image handling

Multer validates image MIME types and limits uploads to five files per post, with a 5 MB limit per file. New uploads are stored in the `postImages` GridFS bucket in MongoDB. The API streams them through `/uploads/:fileId`. Existing older uploads stored in `server/uploads` remain served as static files for local compatibility.

## Event concurrency

Joining an event uses a MongoDB `findOneAndUpdate` filter that checks the participant count against capacity and excludes users already in the participants array. The update adds the participant and increments the count atomically, preventing capacity oversubscription from simultaneous join attempts.

## Admin KPIs

The administrator overview endpoint aggregates counts for users, active users, daily active users, communities, pending memberships, posts, events and reports. Participation and engagement figures are computed from persisted event/post records. These are operational indicators, not independent analytics instrumentation.

## API route groups

| Prefix | Responsibility |
|---|---|
| `/api/auth` | Register, login, current user and profile update |
| `/api/communities` | Community discovery, creation, approval and moderator operations |
| `/api/memberships` | User memberships and community membership review |
| `/api/posts` | Community feed, create, pin and remove posts |
| `/api/interactions` | Like, comment, remove comment and share |
| `/api/events` | Create/update/cancel events and join/leave |
| `/api/notifications` | List and mark notifications read |
| `/api/admin` | Platform overview, user/role management, global membership review and taxonomy |
| `/api/reports` | Submit, list and review abuse reports |

## Configuration

Create `server/.env` from `server/.env.example`. Required values: `MONGODB_URI`, `JWT_SECRET`; `PORT` and `CLIENT_ORIGIN` are also supported. For Vercel, configure the same values as project Environment Variables and use MongoDB Atlas. Do not commit `.env`, database credentials, or JWT secrets.

## Local verification

Run the API and Vite client in separate terminals. Verify user registration/login, community creation/approval, membership approval, image upload and display, post interactions, event capacity, notifications, admin role management and report resolution. Run `npm run build` in `client` to verify the production frontend build.
