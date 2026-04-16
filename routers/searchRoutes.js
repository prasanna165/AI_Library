const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Book = require("../models/Book");

const { Pinecone } = require("@pinecone-database/pinecone");
const { createEmbedding } = require("../utils/embeddings");

// Create Pinecone only after env exists
const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY,
});

const getIndex = () => {
  const indexName = process.env.PINECONE_INDEX?.trim();
  if (!indexName) throw new Error("PINECONE_INDEX missing in .env");
  return pinecone.index(indexName);
};

router.get("/moods", async (req, res) => {
  try {
    const q = req.query.q?.trim();
    if (!q) return res.status(400).json({ message: "Query is required" });

    // 1) Gemini embedding via shared utility
    const vector = await createEmbedding(q);

    // 2) Pinecone query
    const index = getIndex();
    const searchRes = await index.query({
      vector,
      topK: 12, // Fetch a few more to filter out non-approved if needed
      includeMetadata: true,
    });

    const matches = searchRes.matches || [];

    if (matches.length === 0) {
      return res.json({ results: [] });
    }

    // 3) Extract IDs and fetch full books from MongoDB
    const bookIds = matches
      .map((m) => m.metadata?.bookId)
      .filter((id) => id && mongoose.Types.ObjectId.isValid(id));

    // Fetch books that are approved
    const books = await Book.find({
      _id: { $in: bookIds },
      status: "approved"
    });

    // 4) Preserve order from Pinecone and merge score
    const results = matches.map((match) => {
      const book = books.find((b) => b._id.toString() === match.metadata?.bookId);
      if (!book) return null;

      // Return plain object with score
      return {
        ...book.toObject(),
        score: match.score
      };
    }).filter(item => item !== null);

    res.json({ results });
  } catch (err) {
    console.error("Mood search error:", err);
    res.status(500).json({ message: err.message || "Mood search failed" });
  }
});

module.exports = router;
