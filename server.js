// process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const path = require("path");

const connectDB = require("./config/db");

// ✅ Load .env FIRST (before importing any routes)
dotenv.config();

const app = express();

// ✅ Connect DB
connectDB();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ STATIC FILES (for cover + pdf)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Routes (IMPORT AFTER dotenv.config)
const userRouter = require("./routers/userRouter");
const bookRouter = require("./routers/bookRoutes");
const reviewRoutes = require("./routers/reviewRoutes");
const chatRoutes = require("./routers/chatRoutes");
const searchRoutes = require("./routers/searchRoutes");

// API Routes
app.use("/api/users", userRouter);
app.use("/api/books", bookRouter);
app.use("/api/reviews", reviewRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/search", searchRoutes);

// Test Route
app.get("/", (req, res) => {
  res.send("API running...");
});

app.get("/api/test-error", (req, res) => {
  throw new Error("INTENTIONAL TEST ERROR");
});

// Debug env check
console.log("ENV CHECK:", {
  pinecone: !!process.env.PINECONE_API_KEY,
  pineconeIndex: process.env.PINECONE_INDEX,
  gemini: !!process.env.GEMINI_API_KEY,
});

// Final Error Handler
app.use((err, req, res, next) => {
  console.error("GLOBAL ERROR:", err);
  res.status(500).json({
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  });
});

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

process.on("uncaughtException", (err) => {
  console.error("Critical Uncaught Exception:", err);
});
process.on("unhandledRejection", (err) => {
  console.error("Unhandled Rejection:", err);
});
