# Product Requirements Document (PRD)
## Hometown Hub – Digital Community Platform

### 1. Context and problem
People move away from their hometowns for work or education and lose touch with local communities. General-purpose social platforms do not provide a focused space for city/village groups, local announcements, events and collaboration. Hometown Hub centralises those interactions.

### 2. Product objectives
- Connect people from the same city or village.
- Provide a central feed for local posts, announcements and discussions.
- Support local event creation and participation.
- Encourage community bonding, local initiatives and preservation of culture.
- Support community-led moderation and platform-level administration.

### 3. Scope
**In scope:** responsive web platform, registration/login, hometown profiles, community creation and membership, posts and announcements, images, likes/comments/shares, events, notifications, moderator workflows, platform administration and reports.

**Out of scope:** native mobile apps, paid advertising, advanced AI moderation and government/emergency alert integrations.

### 4. User roles
- **User:** register, maintain profile, discover/join communities, publish posts, interact with posts, create/join events and view notifications.
- **Community moderator:** review membership requests for assigned communities, manage community moderators, pin/remove posts and moderate comments.
- **Platform administrator:** approve/reject community requests, manage users and platform moderators, review abuse reports, and maintain community categories/tags.

### 5. Functional requirements and implementation map
| Requirement | Application area |
|---|---|
| Registration and login | `/register`, `/login`, `/api/auth` |
| Hometown profile | `/profile`, `/api/auth/profile` |
| Create/discover/join communities | `/communities`, `/api/communities` |
| Community approval | Admin dashboard and `/api/communities/admin` |
| Posts, images and announcements | Community feed, `/api/posts` |
| Like/comment/share | Community feed, `/api/interactions` |
| Events and participation | Community events, `/api/events` |
| Notifications | `/notifications`, `/api/notifications` |
| Member request approval | Community moderator and admin dashboard |
| Rules and guidelines | Community creation/details |
| Post/comment moderation and pinning | Community details and `/api/posts`, `/api/interactions` |
| User/moderator management | Admin dashboard and `/api/admin` |
| Abuse reports and disputes | Community feed and `/api/reports` |
| Categories and tags | Admin dashboard taxonomy editor |
| Platform activity KPIs | Admin dashboard overview |

### 6. Non-functional requirements
- **Performance:** optimise frontend assets and database queries; the stated under-three-second page-load target must be measured on the final deployment and representative network/device conditions.
- **Security:** password hashing, signed JWT authentication, protected role-based endpoints, environment-based secrets, validation and file upload limits.
- **Usability:** responsive layouts and simple navigation for desktop and mobile browser widths.
- **Scalability:** MongoDB collections and indexes support multiple communities and locations. Event joining uses an atomic capacity condition to avoid overbooking under concurrent requests.

### 7. Data entities
Users, Communities, Memberships, Posts, Comments, Events, Notifications and Reports. Community records include name, city/village location, description, category, tags, member count, creator, moderators and approval state.

### 8. KPI definitions
- Registered users: total User documents.
- Active users: User documents with `isActive=true`.
- Daily active users: active users whose `lastActiveAt` falls after local server-day start.
- Active communities: approved and active Community documents.
- Community growth: total and newly created communities over time (creation timestamps are stored).
- Post engagement: total likes + comments + shares divided by non-removed posts (dashboard displays interactions per post).
- Event participation: total participants divided by total event capacity (dashboard percentage).

### 9. Assumptions and constraints
Users have internet access and are willing to join local communities. Community moderators are expected to review content and member requests. Content moderation requires human judgement. Phase 1 does not integrate government emergency alerts or AI moderation.

### 10. Clarification required
The source brief says “Pandit onboarding module” and “Sample Pandit Data”, but provides no Pandit role or Pandit-specific workflow. The platform implements user onboarding and community onboarding. Confirm whether “Pandit” is a typo for “user/community” with the mentor before treating a separate Pandit module as a required deliverable.
