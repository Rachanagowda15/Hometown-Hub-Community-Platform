const mongoose = require("mongoose");

let connectionPromise = null;

const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) throw new Error("MONGODB_URI is missing from the environment");
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!connectionPromise) {
    connectionPromise = mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 15000,
      connectTimeoutMS: 15000,
      autoSelectFamily: false,
    }).then(() => {
      console.log("MongoDB connected successfully");
      return mongoose.connection;
    }).catch((error) => {
      connectionPromise = null;
      console.error("MongoDB connection failed:", error.message);
      throw error;
    });
  }
  return connectionPromise;
};

module.exports = connectDB;
