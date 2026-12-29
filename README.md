# 🏡 Hometown Hub – Digital Community Platform

A responsive digital community platform designed to connect hometown residents, strengthen local engagement and bring communities together through a shared online space.

Hometown Hub enables users to discover city and village communities, share updates, participate in discussions, explore local events and stay connected. It also provides administrative tools for managing communities, memberships, users and platform activities.

## ✨ Key Features

### 👤 User Management
- User registration and secure login.
- Personal profiles and hometown information.
- User authentication and role-based access.

### 🏘️ Community Management
- Discover city and village communities.
- Request to create new communities.
- Apply for community membership.
- Membership approval and rejection.
- Community moderators and management.

### 📝 Community Interaction
- Create text and image posts.
- Share announcements and updates.
- Like and comment on posts.
- Pin and moderate posts and comments.

### 📅 Events and Notifications
- Create and explore community events.
- Join or leave events.
- Event capacity management.
- Notifications with read/unread status.

### 🛡️ Platform Administration
- Dedicated platform administrator dashboard.
- Community creation request management.
- Membership request management.
- User and role management.
- Abuse reporting and moderation.
- Community categories, tags and platform activity overview.

## 🛠️ Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, CSS, Bootstrap |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Image Storage | MongoDB GridFS |
| API | REST APIs |
| Development Tools | VS Code, npm, Git, GitHub |
| Deployment Target | Vercel |

## 🏗️ Project Structure

```text
Hometown-Hub/
│
├── client/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── App.jsx
│       └── main.jsx
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── server.js
│   └── .env.example
│
├── docs/
│   ├── PRD.md
│   ├── TECHNICAL_DOCUMENTATION.md
│   └── TESTING_CHECKLIST.md
│
├── run-local.ps1
├── vercel.json
└── README.md
```

## ⚙️ Installation and Setup

### Prerequisites

- Node.js 22 LTS
- npm
- MongoDB Atlas account or local MongoDB instance
- Visual Studio Code (recommended)

### 1. Clone the repository

```bash
git clone https://github.com/Rachanagowda15/Hometown-Hub-Community-Platform.git
cd Hometown-Hub-Community-Platform
```

### 2. Configure environment variables

Navigate to the `server` folder.

Copy `.env.example` and create a new file named `.env`.

Configure the following variables:

```env
MONGODB_URI=your_mongodb_connection_string
PORT=5000
JWT_SECRET=your_secure_random_secret
CLIENT_ORIGIN=http://localhost:5173
```

Use your own MongoDB connection string and a strong JWT secret.

**Important:** Never upload your `.env` file or expose database credentials and secret keys publicly.

### 3. Install dependencies

From the project root:

```powershell
cd server
npm install
cd ..\client
npm install
```

### 4. Start the backend

Open the first terminal:

```powershell
cd server
npm run dev
```

Backend API:

`http://localhost:5000`

### 5. Start the frontend

Open a second terminal:

```powershell
cd client
npm run dev
```

Open the frontend:

`http://localhost:5173`

The Vite configuration proxies API and upload requests to the Express backend.

## 🔐 Administrator Setup

To create a platform administrator:

1. Register a normal user through the application.
2. Navigate to the server directory.
3. Run:

```powershell
npm run make-admin -- your-registered-email@example.com
```

4. Sign out and sign back in to refresh the user's role.

The platform uses role-based access to distinguish regular users from platform administrators.

There is no hardcoded public administrator password.

## 🧪 Build and Testing

To verify the frontend production build:

```powershell
cd client
npm run build
```

The application should also be tested for:

- User registration and login.
- Profile management.
- Community discovery and membership.
- Posts, comments and announcements.
- Events and notifications.
- Admin dashboard access.
- Community and membership approvals.
- User and report moderation.

See `docs/TESTING_CHECKLIST.md` for the testing checklist.

## 🚀 Deployment

The repository includes a root-level `vercel.json` configuration for the Vercel monorepo deployment target.

Before deployment, configure these environment variables in Vercel:

- `MONGODB_URI`
- `JWT_SECRET`
- `CLIENT_ORIGIN`

Use a MongoDB Atlas database accessible from the deployment environment.

Post images are stored using MongoDB GridFS.

A successful local build does not guarantee successful cloud deployment. Test all application workflows in the deployed environment before sharing the live application.

## 📚 Documentation

Additional project documentation is available in the `docs/` directory:

- **PRD.md** – Product Requirements Document.
- **TECHNICAL_DOCUMENTATION.md** – Technical implementation details.
- **TESTING_CHECKLIST.md** – Application testing checklist.

## 📌 Project Scope

Hometown Hub focuses on general user onboarding, community creation, local discussions, event participation and platform administration.

The project does not claim a separate Pandit-specific onboarding workflow because the available requirements do not define its detailed functionality or acceptance criteria.

## 👩‍💻 Author

**Rachana V**

GitHub: [Rachanagowda15](https://github.com/Rachanagowda15)

---

*Hometown Hub – Bringing Hometown Communities Together.*