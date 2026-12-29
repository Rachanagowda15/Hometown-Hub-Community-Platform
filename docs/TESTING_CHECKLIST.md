# Hometown Hub – Manual Testing Checklist

Use a real MongoDB test database. Create two normal accounts in different browser sessions and promote one account to platform admin before testing administrator screens.

## Account and profile
- [ ] Register with name, email, password, hometown and city/village type.
- [ ] Reject a duplicate email and invalid/short password.
- [ ] Log in with valid credentials; reject invalid credentials.
- [ ] View and update profile hometown, type, bio and interests.
- [ ] Deactivate a test user as admin and confirm that account cannot log in.

## Community lifecycle
- [ ] Create a city community and a village community.
- [ ] Confirm newly submitted communities are pending and not listed publicly.
- [ ] Approve one community and reject another from the platform admin dashboard.
- [ ] Confirm the creator receives an approval notification.
- [ ] Search/filter approved communities and view community details.
- [ ] Request to join a community; approve and reject separate requests.
- [ ] Confirm member count and member notification update after approval.
- [ ] Assign/remove a community moderator.
- [ ] Update community rules as a moderator and confirm a normal member cannot.
- [ ] Update category and tags as platform admin.

## Posts and moderation
- [ ] Publish a text post and a post with one or more images.
- [ ] Confirm uploaded images display after refresh (GridFS in MongoDB).
- [ ] Publish an announcement as a moderator and confirm members receive notifications.
- [ ] Confirm a normal member cannot publish an announcement or pin/remove posts.
- [ ] Like/unlike, comment, remove a comment as moderator, and share a post.
- [ ] Pin/unpin a post and report a post for abuse.

## Events
- [ ] Create an event with valid start/end times and capacity.
- [ ] Reject invalid date ranges and invalid capacity.
- [ ] Join and leave an event; confirm participant count.
- [ ] Try joining when event is full and confirm no over-capacity booking.
- [ ] Try concurrent joins against a low-capacity test event and verify capacity is never exceeded.
- [ ] Update and cancel an event; verify notifications and event state.

## Notifications and platform administration
- [ ] View notifications and mark one/all as read.
- [ ] Confirm the admin dashboard displays user, community, post, event and report KPIs.
- [ ] Promote/demote a platform moderator and change a user's active state.
- [ ] Review a report, resolve it and dismiss a separate report.
- [ ] Confirm non-admin accounts cannot access `/admin` API endpoints.

## Deployment and performance
- [ ] Run the production frontend build successfully.
- [ ] Deploy to Vercel with `MONGODB_URI`, `JWT_SECRET` and `CLIENT_ORIGIN` configured.
- [ ] Test every workflow against the deployed URL, including image upload/display.
- [ ] Measure page-load performance on a representative device/network to verify the under-three-second target; record the tool, device and results in the project report.
