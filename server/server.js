const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const { streamImage } = require("./utils/gridfsStorage");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const communityRoutes = require("./routes/communityRoutes");
const membershipRoutes = require("./routes/membershipRoutes");
const postRoutes = require("./routes/postRoutes");
const interactionRoutes = require("./routes/interactionRoutes");
const eventRoutes = require("./routes/eventRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const adminRoutes = require("./routes/adminRoutes");
const reportRoutes = require("./routes/reportRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(",") : true }));
app.use(express.json({ limit: "1mb" }));
// Serverless requests establish/reuse the MongoDB connection before handlers run.
app.use(async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) await connectDB();
    next();
  } catch (error) {
    console.error("Database unavailable:", error.message);
    res.status(503).json({ success: false, message: "Database connection unavailable." });
  }
});
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.get("/uploads/:fileId", (req, res) => {
  streamImage(req.params.fileId, res).then((handled) => {
    if (!handled && !res.headersSent) res.status(404).json({ success: false, message: "Image not found." });
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/communities", communityRoutes);
app.use("/api/memberships", membershipRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/interactions", interactionRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/reports", reportRoutes);

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Hometown Hub API is running"
  });
});

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Hometown Hub server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = app;