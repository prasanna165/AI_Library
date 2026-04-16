const Book = require("../models/Book");
const User = require("../models/User");

// ✅ AI + Vector Imports
const { generateBookSummary } = require("../utils/gemini");
const { createEmbedding } = require("../utils/embeddings");
const { upsertBookEmbedding } = require("../utils/pinecone");

/* ======================
   AUTHOR - UPLOAD BOOK
   POST /api/books/upload
====================== */
exports.uploadBook = async (req, res) => {
  try {
    const { title, description, authorName, genre, moodTags, price } =
      req.body || {};

    if (!title || !description || !authorName || !genre) {
      return res.status(400).json({ message: "All text fields are required" });
    }

    if (!req.files || !req.files.pdf || !req.files.cover) {
      return res
        .status(400)
        .json({ message: "PDF and Cover Image are required" });
    }

    const pdfUrl = req.files.pdf[0].path.replace(/\\/g, "/");
    const coverImageUrl = req.files.cover[0].path.replace(/\\/g, "/");

    // ✅ 1) Generate AI summary + tags (Gemini)
    let aiSummaryData = { summary: "", moodTags: [], topicTags: [] };

    try {
      aiSummaryData = await generateBookSummary({
        title,
        description,
        authorName,
        genre,
      });
    } catch (err) {
      console.log("Gemini summary error:", err.message);
    }

    // Decide final mood tags:
    const finalMoodTags = moodTags
      ? moodTags.split(",").map((tag) => tag.trim())
      : aiSummaryData.moodTags || [];

    // Create book in MongoDB first
    const book = await Book.create({
      title,
      description,
      authorName,
      genre,
      moodTags: finalMoodTags,

      // ✅ New AI fields
      summary: aiSummaryData.summary || "",
      summaryTags: aiSummaryData.topicTags || [],
      pineconeId: "",

      price: price ? Number(price) : 0,
      pdfUrl,
      coverImageUrl,
      uploadedBy: req.user._id,
      status: "pending", // require admin approval

      views: 0,
      downloads: 0,
      wishlistCount: 0,

      averageRating: 0,
      totalReviews: 0,

      reviews: [],
    });

    // ✅ 2) Create embedding + store in Pinecone
    try {
      const pineconeId = `book-${book._id}`;

      const textForEmbedding = `
Title: ${title}
Author: ${authorName}
Genre: ${genre}
Summary: ${book.summary}
Description: ${description}
MoodTags: ${(book.moodTags || []).join(", ")}
`;

      const vector = await createEmbedding(textForEmbedding);

      await upsertBookEmbedding({
        pineconeId,
        vector,
        metadata: {
          bookId: book._id.toString(),
          title,
          authorName,
          genre,
          status: book.status,
        },
      });

      // save pineconeId in mongo
      book.pineconeId = pineconeId;
      await book.save();
    } catch (err) {
      console.log("Pinecone embedding error:", err.message);
    }

    res.status(201).json({
      message: "Book uploaded successfully (AI summary created)",
      book,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   READER - GET ALL BOOKS
   GET /api/books?search=&genre=&sort=
====================== */
exports.getAllBooks = async (req, res) => {
  try {
    const { search, genre, sort } = req.query;

    let query = { status: "approved" };

    // Search
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { authorName: { $regex: search, $options: "i" } },
        { genre: { $regex: search, $options: "i" } },
      ];
    }

    // Filter by genre
    if (genre) {
      query.genre = genre;
    }

    // Sort
    let sortOption = { createdAt: -1 }; // newest
    if (sort === "oldest") sortOption = { createdAt: 1 };
    if (sort === "popular") sortOption = { views: -1 };
    if (sort === "downloads") sortOption = { downloads: -1 };
    if (sort === "rating") sortOption = { averageRating: -1 };

    const books = await Book.find(query).sort(sortOption);

    res.json({
      message: "Books fetched successfully",
      total: books.length,
      books,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   READER - GET BOOK BY ID
   GET /api/books/:id
====================== */
exports.getBookById = async (req, res) => {
  try {
    const book = await Book.findOne({
      _id: req.params.id,
      status: "approved",
    });

    if (!book) {
      return res.status(404).json({ message: "Book not found or not approved" });
    }

    res.json({
      message: "Book fetched successfully",
      book,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   READER - READ BOOK
   GET /api/books/:id/read
====================== */
exports.readBook = async (req, res) => {
  try {
    const book = await Book.findOne({
      _id: req.params.id,
      status: "approved",
    });

    if (!book) return res.status(404).json({ message: "Book not found" });

    book.views = (book.views || 0) + 1;

    await book.save();

    res.status(200).json({
      message: "Read count updated",
      views: book.views,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   READER - DOWNLOAD BOOK
   GET /api/books/:id/download
====================== */
exports.downloadBook = async (req, res) => {
  try {
    const book = await Book.findOne({
      _id: req.params.id,
      status: "approved",
    });

    if (!book) return res.status(404).json({ message: "Book not found" });

    book.downloads = (book.downloads || 0) + 1;
    await book.save();

    // Save in user downloadedBooks
    if (req.user && req.user._id) {
      await User.findByIdAndUpdate(
        req.user._id,
        { $addToSet: { downloadedBooks: book._id } },
        { new: true }
      );
    }

    res.status(200).json({
      message: "Download count updated",
      downloads: book.downloads,
      pdfUrl: book.pdfUrl,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   READER - ADD REVIEW
   POST /api/books/:id/reviews
====================== */
exports.addReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;

    if (!rating || !comment) {
      return res
        .status(400)
        .json({ message: "Rating and comment are required" });
    }

    const book = await Book.findOne({
      _id: req.params.id,
      status: "approved",
    });

    if (!book) return res.status(404).json({ message: "Book not found" });

    const alreadyReviewed = book.reviews.find(
      (r) => r.readerId.toString() === req.user._id.toString()
    );

    if (alreadyReviewed) {
      return res.status(400).json({ message: "You already reviewed this book" });
    }

    const review = {
      readerId: req.user._id,
      readerName: req.user.name,
      readerAvatar: req.user.avatar || "",
      rating: Number(rating),
      comment,
    };

    book.reviews.push(review);

    book.totalReviews = book.reviews.length;

    const totalRating = book.reviews.reduce((sum, r) => sum + r.rating, 0);
    book.averageRating = totalRating / book.reviews.length;

    await book.save();

    res.status(201).json({
      message: "Review added successfully",
      averageRating: book.averageRating,
      totalReviews: book.totalReviews,
      reviews: book.reviews,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   READER - UPDATE REVIEW
   PUT /api/books/:id/reviews
====================== */
exports.updateReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;

    if (!rating || !comment) {
      return res
        .status(400)
        .json({ message: "Rating and comment are required" });
    }

    const book = await Book.findOne({
      _id: req.params.id,
      status: "approved",
    });

    if (!book) return res.status(404).json({ message: "Book not found" });

    const review = book.reviews.find(
      (r) => r.readerId.toString() === req.user._id.toString()
    );

    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    review.rating = Number(rating);
    review.comment = comment;

    const totalRating = book.reviews.reduce((sum, r) => sum + r.rating, 0);
    book.averageRating = totalRating / book.reviews.length;
    book.totalReviews = book.reviews.length;

    await book.save();

    res.json({
      message: "Review updated successfully",
      averageRating: book.averageRating,
      totalReviews: book.totalReviews,
      reviews: book.reviews,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   READER - GET REVIEWS
   GET /api/books/:id/reviews
====================== */
exports.getReviews = async (req, res) => {
  try {
    const book = await Book.findOne({
      _id: req.params.id,
      status: "approved",
    });

    if (!book) return res.status(404).json({ message: "Book not found" });

    res.json({
      message: "Reviews fetched successfully",
      totalReviews: book.reviews.length,
      reviews: book.reviews,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   AUTHOR - UPDATE BOOK
   PUT /api/books/:id
====================== */
exports.updateBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) return res.status(404).json({ message: "Book not found" });

    if (book.uploadedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not allowed" });
    }

    const { title, description, genre, moodTags, price } = req.body || {};

    if (title) book.title = title;
    if (description) book.description = description;
    if (genre) book.genre = genre;
    if (moodTags) book.moodTags = moodTags.split(",").map((tag) => tag.trim());
    if (price !== undefined) book.price = Number(price);

    if (req.files) {
      if (req.files.pdf) book.pdfUrl = req.files.pdf[0].path.replace(/\\/g, "/");
      if (req.files.cover)
        book.coverImageUrl = req.files.cover[0].path.replace(/\\/g, "/");
    }

    await book.save();

    res.json({
      message: "Book updated successfully",
      book,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   AUTHOR - DELETE OWN BOOK
   DELETE /api/books/:id
====================== */
exports.deleteBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) return res.status(404).json({ message: "Book not found" });

    if (book.uploadedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not allowed" });
    }

    await book.deleteOne();

    res.json({ message: "Book deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   AUTHOR - GET MY BOOKS
   GET /api/books/author/my-books
====================== */
exports.getAuthorBooks = async (req, res) => {
  try {
    const books = await Book.find({ uploadedBy: req.user._id }).sort({
      createdAt: -1,
    });

    res.json({
      message: "Your books fetched successfully",
      total: books.length,
      books,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   ADMIN - UPDATE BOOK STATUS
   PATCH /api/books/:id/status
====================== */
exports.updateBookStatus = async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;

    if (!["approved", "rejected", "disabled", "pending"].includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const book = await Book.findById(req.params.id);

    if (!book) return res.status(404).json({ message: "Book not found" });

    book.status = status;
    if (rejectionReason) {
      book.rejectionReason = rejectionReason;
    }

    await book.save();

    res.json({
      message: `Book ${status} successfully`,
      book,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   ADMIN - GET PENDING BOOKS
   GET /api/books/pending
====================== */
exports.getPendingBooks = async (req, res) => {
  try {
    const books = await Book.find({ status: "pending" }).sort({ createdAt: -1 });
    res.json({
      message: "Pending books fetched",
      total: books.length,
      books,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ======================
   READER - GET MOOD TAGS
   GET /api/books/moods/tags
====================== */
exports.getMoodTags = async (req, res) => {
  try {
    const moodTags = await Book.distinct("moodTags", { status: "approved" });
    res.json({
      message: "Mood tags fetched successfully",
      tags: moodTags,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
