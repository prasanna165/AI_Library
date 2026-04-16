const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authentication");
const { authorizeRoles } = require("../middleware/authorisation");

const {
   adminRegister,
   adminLogin,
   adminCreateUser,
   getAdminDashboardStats,
   getAllUsers,
   toggleUserStatus,
   registerUser,
   loginUser,

   // wishlist + downloads
   addToWishlist,
   removeFromWishlist,
   getWishlist,
   getWishlistBookById,
   getDownloadedBooks,

   // Settings
   updateProfile,
   changePassword
} = require("../controller/userControllers");

const multer = require('multer');
const path = require('path');

// Configure Multer for Avatar Uploads
const storage = multer.diskStorage({
   destination: (req, file, cb) => {
      cb(null, 'uploads/');
   },
   filename: (req, file, cb) => {
      cb(null, Date.now() + path.extname(file.originalname));
   }
});

const upload = multer({ storage });

/* ======================
   ADMIN ROUTES
====================== */

// Admin register (Only 1 time)
router.post("/admin/register", adminRegister);

// Admin login
router.post("/admin/login", adminLogin);

// Admin dashboard stats
router.get(
   "/admin/stats",
   protect,
   authorizeRoles("admin"),
   getAdminDashboardStats
);

// Admin get all users
router.get(
   "/admin/all-users",
   protect,
   authorizeRoles("admin"),
   getAllUsers
);

// Admin toggle user status
router.patch(
   "/admin/toggle-status/:id",
   protect,
   authorizeRoles("admin"),
   toggleUserStatus
);

// Admin creates author/reader
router.post(
   "/admin/create-user",
   protect,
   authorizeRoles("admin"),
   adminCreateUser
);

/* ======================
   AUTHOR / READER AUTH
====================== */
router.post("/register", registerUser);
router.post("/login", loginUser);

/* ======================
   WISHLIST ROUTES
====================== */

// Add book to wishlist
router.post("/wishlist", protect, addToWishlist);

// Remove book from wishlist
router.delete("/wishlist/:bookId", protect, removeFromWishlist);

// Get wishlist
router.get("/wishlist", protect, getWishlist);

// Get book by ID from wishlist
router.get("/wishlist/:bookId", protect, getWishlistBookById);

/* ======================
   DOWNLOADS ROUTE
====================== */

// Get downloaded books
router.get("/downloads", protect, getDownloadedBooks);

/* ======================
   SETTINGS ROUTES
====================== */

// Update Profile (Name, Avatar)
router.put("/profile", protect, upload.single('avatar'), updateProfile);

// Change Password
router.put("/change-password", protect, changePassword);

module.exports = router;
