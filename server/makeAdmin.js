const mongoose = require("mongoose");
require("dotenv").config();
const User = require("./models/User");

async function makeAdmin() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) {
    console.error("Usage: npm run make-admin -- user@example.com");
    process.exitCode = 1;
    return;
  }
  try {
    if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is missing from server/.env");
    await mongoose.connect(process.env.MONGODB_URI);
    const user = await User.findOne({ email });
    if (!user) throw new Error(`No registered user found for ${email}. Register first, then run this command.`);
    user.role = "admin";
    await user.save();
    console.log(`${user.email} now has the platform admin role.`);
  } catch (error) {
    console.error("Could not assign admin role:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
}

makeAdmin();
