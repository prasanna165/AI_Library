const User = require("../models/User");
const Book = require("../models/Book");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const fs = require('fs');
const path = require('path');

/* ======================
   CREATE TOKEN FUNCTION
====================== */
const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: "1d" });
};

/* ======================
   ADMIN REGISTER (Only one time)
====================== */
exports.adminRegister = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const adminExists = await User.findOne({ email, role: "admin" });
    if (adminExists)
      return res.status(400).json({ message: "Admin already exists" });

    // const hashedPassword = await bcrypt.hash(password, 10);

    const admin = await User.create({
      name,
      email: email.toLowerCase().trim(),
      password: password,
      role: "admin",
    });

    res.status(201).json({
      message: "Admin registered successfully",
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   USER REGISTER (READER)
====================== */
exports.registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({ message: "User already exists" });
    }

    // const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: normalizedEmail,
      password: password,
      role: "reader",
    });

    const token = generateToken(user._id, user.role);

    res.status(201).json({
      message: "User registered successfully",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        wishlist: [],
        downloadedBooks: [],
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   ADMIN LOGIN
====================== */
exports.adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const admin = await User.findOne({ email: normalizedEmail, role: "admin" });
    if (!admin) return res.status(404).json({ message: "Admin not found" });

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch)
      return res.status(401).json({ message: "Invalid credentials" });

    const token = generateToken(admin._id, admin.role);

    res.json({
      message: "Admin login successful",
      token,
      user: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   ADMIN CREATES AUTHOR / READER
====================== */
exports.adminCreateUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!["author", "reader"].includes(role)) {
      return res.status(400).json({
        message: "Admin can create only author or reader",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists)
      return res.status(400).json({ message: "User already exists" });

    // const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: normalizedEmail,
      password: password,
      role,
    });

    res.status(201).json({
      message: `${role} created successfully`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   LOGIN AUTHOR / READER
====================== */
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.role === "admin") {
      return res.status(403).json({
        message: "Admin must login using /admin/login",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(401).json({ message: "Invalid credentials" });

    const token = generateToken(user._id, user.role);

    res.json({
      message: "Login successful",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        wishlist: user.wishlist || [],
        downloadedBooks: user.downloadedBooks || [],
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* =========================================================
   WISHLIST FUNCTIONS (wishlistCount++ / wishlistCount--)
========================================================= */

/* ======================
   GET USER WISHLIST
   GET /api/users/wishlist
====================== */
exports.getWishlist = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate("wishlist");
    res.json({ wishlist: user.wishlist || [] });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   ADD TO WISHLIST
   POST /api/users/wishlist
====================== */
exports.addToWishlist = async (req, res) => {
  try {
    const { bookId } = req.body;

    if (!bookId) {
      return res.status(400).json({ message: "bookId is required" });
    }

    const user = await User.findById(req.user.id);
    const book = await Book.findById(bookId);

    if (!book) return res.status(404).json({ message: "Book not found" });

    const exists = user.wishlist.some((id) => id.toString() === bookId);

    if (exists) {
      return res.status(400).json({ message: "Book already in wishlist" });
    }

    user.wishlist.push(bookId);
    await user.save();

    book.wishlistCount = (book.wishlistCount || 0) + 1;
    await book.save();

    res.json({
      message: "Book added to wishlist",
      wishlist: user.wishlist,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   REMOVE FROM WISHLIST
   DELETE /api/users/wishlist/:bookId
====================== */
exports.removeFromWishlist = async (req, res) => {
  try {
    const { bookId } = req.params;

    const user = await User.findById(req.user.id);
    const book = await Book.findById(bookId);

    if (!book) return res.status(404).json({ message: "Book not found" });

    const exists = user.wishlist.some((id) => id.toString() === bookId);

    if (!exists) {
      return res.status(404).json({ message: "Book not in wishlist" });
    }

    user.wishlist = user.wishlist.filter((id) => id.toString() !== bookId);
    await user.save();

    book.wishlistCount = Math.max((book.wishlistCount || 0) - 1, 0);
    await book.save();

    res.json({
      message: "Book removed from wishlist",
      wishlist: user.wishlist,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* =========================================================
   DOWNLOADS
========================================================= */

/* ======================
   GET WISHLIST BOOK BY ID
   GET /api/users/wishlist/:bookId
====================== */
exports.getWishlistBookById = async (req, res) => {
  try {
    const { bookId } = req.params;

    const user = await User.findById(req.user.id);

    // Check if bookId exists in wishlist
    const exists = user.wishlist.some((id) => id.toString() === bookId);

    if (!exists) {
      return res.status(404).json({ message: "Book not found in wishlist" });
    }

    // Get full book details
    const book = await Book.findById(bookId);

    res.json({
      message: "Wishlist book fetched successfully",
      book,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   GET USER DOWNLOADED BOOKS
   GET /api/users/downloads
====================== */
exports.getDownloadedBooks = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate("downloadedBooks");
    res.json({ downloadedBooks: user.downloadedBooks || [] });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* =========================================================
   ADMIN FUNCTIONS
   ========================================================= */

/* ======================
   ADMIN - DASHBOARD STATS
   GET /api/users/admin/stats
====================== */
exports.getAdminDashboardStats = async (req, res) => {
  try {
    const totalBooks = await Book.countDocuments();
    const approvedBooks = await Book.countDocuments({ status: "approved" });
    const pendingBooks = await Book.countDocuments({ status: "pending" });

    const totalAuthors = await User.countDocuments({ role: "author" });
    const totalReaders = await User.countDocuments({ role: "reader" });
    const totalAdmins = await User.countDocuments({ role: "admin" });

    res.json({
      message: "Admin stats fetched successfully",
      stats: {
        totalBooks,
        approvedBooks,
        pendingBooks,
        totalAuthors,
        totalReaders,
        totalAdmins
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   ADMIN - GET ALL USERS
   GET /api/users/admin/all-users
====================== */
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find({}, "-password").sort({ createdAt: -1 });

    // Enrich users with book counts
    const usersWithCounts = await Promise.all(users.map(async (user) => {
      const booksCount = await Book.countDocuments({ uploadedBy: user._id });
      return {
        ...user.toObject(),
        booksCount
      };
    }));

    res.json({
      message: "Users fetched successfully",
      total: usersWithCounts.length,
      users: usersWithCounts
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   ADMIN - TOGGLE USER STATUS
   PATCH /api/users/admin/toggle-status/:id
====================== */
exports.toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.status = user.status === "active" ? "blocked" : "active";
    await user.save();

    res.json({
      message: `User ${user.status === "active" ? "unblocked" : "blocked"} successfully`,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
  res.status(500).json({ message: error.message });
}
  ;

/* ======================
   UPDATE PROFILE
   PUT /api/users/profile
====================== */
exports.updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (req.body.name) user.name = req.body.name;

    // Handle avatar upload if present
    if (req.file) {
      user.avatar = `http://localhost:5000/uploads/${req.file.filename}`;
    }

    await user.save();

    res.json({
      message: "Profile updated successfully",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        wishlist: user.wishlist,
        downloadedBooks: user.downloadedBooks
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   CHANGE PASSWORD
   PUT /api/users/change-password
====================== */
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id);

    if (!user) return res.status(404).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) return res.status(400).json({ message: "Incorrect current password" });

    if (newPassword.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: "Password changed successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};