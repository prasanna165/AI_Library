const express = require("express");
const router = express.Router();

const multer = require("multer");

const { protect } = require("../middleware/authentication");
const { authorizeRoles } = require("../middleware/authorisation");

const {
  uploadBook,
  getAllBooks,
  getBookById,
  deleteBook,
  readBook,
  addReview,
  updateReview,
  getReviews,
  updateBook,
  getAuthorBooks,
  downloadBook,
  updateBookStatus,
  getPendingBooks,
  getMoodTags,moodMatch
} = require("../controller/bookController");

/* ======================
   MULTER CONFIG
====================== */
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === "pdf") {
      cb(null, "uploads/pdfs");
    } else if (file.fieldname === "cover") {
      cb(null, "uploads/covers");
    } else {
      cb(new Error("Unexpected field"), false);
    }
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage });

/* ======================
   ADMIN ROUTES
====================== */

// pending books (MOVE TO TOP to avoid collision with :id)
router.get("/pending", protect, authorizeRoles("admin"), getPendingBooks);

/* ======================
   READER - PUBLIC
===================== */

// get all approved books
router.get("/", getAllBooks);

/* ======================
   AUTHOR ROUTES
====================== */

// author get own books (MOVE BEFORE :id)
router.get(
  "/author/my-books",
  protect,
  authorizeRoles("author"),
  getAuthorBooks
);

/* ======================
   READER - SPECIFIC
====================== */

// get book by id
router.get("/:id", getBookById);

/* ======================
   READER - TRACKING
====================== */

// views++
router.get("/:id/read", protect, authorizeRoles("reader"), readBook);

// downloads++
router.get("/:id/download", protect, authorizeRoles("reader"), downloadBook);

/* ======================
   REVIEWS
====================== */

// get reviews
router.get("/:id/reviews", getReviews);

// add review
router.post(
  "/:id/reviews",
  protect,
  authorizeRoles("reader", "author"),
  addReview
);

// update review
router.put(
  "/:id/reviews",
  protect,
  authorizeRoles("reader", "author"),
  updateReview
);

// upload book
router.post(
  "/upload",
  protect,
  authorizeRoles("author"),
  upload.fields([
    { name: "pdf", maxCount: 1 },
    { name: "cover", maxCount: 1 },
  ]),
  uploadBook
);

// update book
router.put(
  "/:id",
  protect,
  authorizeRoles("author"),
  upload.fields([
    { name: "pdf", maxCount: 1 },
    { name: "cover", maxCount: 1 },
  ]),
  updateBook
);

// delete book
router.delete("/:id", protect, authorizeRoles("author"), deleteBook);

/* ======================
   ADMIN ROUTES
====================== */

// approve / reject / disable
router.patch("/:id/status", protect, authorizeRoles("admin"), updateBookStatus);

module.exports = router;
