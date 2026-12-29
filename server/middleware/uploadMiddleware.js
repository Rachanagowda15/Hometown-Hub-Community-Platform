const multer = require("multer");

const fileFilter = (req, file, cb) => {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (allowedTypes.includes(file.mimetype)) cb(null, true);
  else cb(new Error("Only JPEG, PNG, WebP, and GIF images are allowed"), false);
};

// Memory storage allows uploaded images to be saved in MongoDB GridFS.
// This keeps images persistent when the API is deployed on serverless hosting.
const uploadPostImages = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
});

module.exports = { uploadPostImages };
