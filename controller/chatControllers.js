const Book = require("../models/Book");
const { createEmbedding } = require("../utils/embeddings");
const { queryBooks } = require("../utils/pinecone");

exports.moodChat = async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ message: "Message is required" });
    }

    // convert user message to embedding
    const vector = await createEmbedding(message);

    // query pinecone
    const matches = await queryBooks(vector, 6, {
      status: "approved",
    });

    const bookIds = matches.map((m) => m.metadata.bookId);

    const books = await Book.find({
      _id: { $in: bookIds },
      status: "approved",
    }).select("title authorName genre summary coverImageUrl moodTags");

    // Mood response (simple)
    let reply = "I understand. Based on your mood, here are some books that may help you:";

    if (!books.length) {
      reply = "I understand. But I couldn't find any approved books that match your mood.";
    }

    res.json({
      reply,
      books,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
