const mongoose = require("mongoose");
const { GridFSBucket, ObjectId } = require("mongodb");

const getBucket = () => new GridFSBucket(mongoose.connection.db, { bucketName: "postImages" });

const storeImageBuffer = (file) => new Promise((resolve, reject) => {
  const bucket = getBucket();
  const id = new ObjectId();
  const upload = bucket.openUploadStreamWithId(id, file.originalname, { contentType: file.mimetype });
  upload.on("error", reject);
  upload.on("finish", () => resolve(`/uploads/${id.toString()}`));
  upload.end(file.buffer);
});

const streamImage = async (fileId, res) => {
  if (!ObjectId.isValid(fileId)) return false;
  try {
    const bucket = getBucket();
    const files = await bucket.find({ _id: new ObjectId(fileId) }).limit(1).toArray();
    if (!files.length) {
      res.status(404).json({ success: false, message: "Image not found." });
      return true;
    }
    res.set("Content-Type", files[0].contentType || "application/octet-stream");
    res.set("Cache-Control", "public, max-age=31536000, immutable");
    bucket.openDownloadStream(new ObjectId(fileId)).on("error", () => {
      if (!res.headersSent) res.status(404).end();
    }).pipe(res);
    return true;
  } catch (error) {
    console.error("GridFS image read error:", error);
    if (!res.headersSent) res.status(500).end();
    return true;
  }
};

module.exports = { storeImageBuffer, streamImage };
