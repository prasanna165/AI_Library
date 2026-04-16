const mongoose = require("mongoose");

/* ======================
   REVIEW SCHEMA
====================== */
const reviewSchema = new mongoose.Schema(
  {
    readerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    readerName: {
      type: String,
      required: true,
    },
    readerAvatar: {
      type: String,
      default: "",
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

/* ======================
   BOOK SCHEMA
====================== */
const bookSchema = new mongoose.Schema(
  {
    // Basic Info
    title: { type: String, required: true },
    description: { type: String, required: true },
    authorName: { type: String, required: true },
    genre: { type: String, required: true },

    moodTags: {
      type: [String],
      default: [],
    },

    price: { type: Number, default: 0 },

    // Files
    pdfUrl: { type: String, required: true },
    coverImageUrl: { type: String, required: true },

    // Uploaded By
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Status
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "disabled"],
      default: "pending",
    },

    // ✅ AI Summary Fields (NEW)
    summary: {
      type: String,
      default: "",
    },

    summaryTags: {
      type: [String],
      default: [],
    },

    pineconeId: {
      type: String,
      default: "",
    },

    // Analytics
    views: { type: Number, default: 0 },
    downloads: { type: Number, default: 0 },
    wishlistCount: { type: Number, default: 0 },
    rejectionReason: { type: String, default: "" },

    // Reviews
    reviews: {
      type: [reviewSchema],
      default: [],
    },
    averageRating: { type: Number, default: 0 },
    totalReviews: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Book || mongoose.model("Book", bookSchema);
