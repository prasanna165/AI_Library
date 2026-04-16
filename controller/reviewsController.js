const Book = require("../models/Book");

exports.getMyReviews = async (req, res) => {
  try {
    const books = await Book.find({ "reviews.readerId": req.user._id });

    const reviews = [];

    books.forEach((book) => {
      book.reviews.forEach((r) => {
        if (r.readerId.toString() === req.user._id.toString()) {
          reviews.push({
            _id: r._id,
            bookId: book._id,
            bookTitle: book.title,
            authorName: book.authorName,
            genre: book.genre,
            coverImage: book.coverImageUrl,
            rating: r.rating,
            comment: r.comment,
            createdAt: r.createdAt,
          });
        }
      });
    });

    res.json({
      message: "My reviews fetched",
      total: reviews.length,
      reviews,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};
