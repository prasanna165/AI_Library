require("dotenv").config();
const mongoose = require("mongoose");
const Book = require("../models/Book");
const { generateBookSummary } = require("../utils/gemini");
const { createEmbedding } = require("../utils/embeddings");
const { upsertBookEmbedding } = require("../utils/pinecone");

async function reindex() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    const books = await Book.find({ status: "approved" });
    console.log(`Found ${books.length} approved books to re-index.`);

    for (const book of books) {
      console.log(`Processing: "${book.title}"`);

      // 1) Generate AI Summary if missing
      if (!book.summary || book.summary.length < 10) {
        console.log(`   Generating AI summary...`);
        try {
          const aiData = await generateBookSummary({
            title: book.title,
            description: book.description,
            authorName: book.authorName,
            genre: book.genre
          });
          book.summary = aiData.summary;
          book.summaryTags = aiData.topicTags;
          if (aiData.moodTags && aiData.moodTags.length > 0) {
              // Merge or replace mood tags? Let's keep existing but add new ones if not present
              const uniqueMoods = new Set([...(book.moodTags || []), ...aiData.moodTags]);
              book.moodTags = Array.from(uniqueMoods);
          }
        } catch (err) {
          console.error(`   Error generating summary for ${book.title}:`, err.message);
        }
      }

      // 2) Create Embedding
      console.log(`   Creating embedding...`);
      try {
        const textForEmbedding = `
Title: ${book.title}
Author: ${book.authorName}
Genre: ${book.genre}
Summary: ${book.summary}
Description: ${book.description}
MoodTags: ${(book.moodTags || []).join(", ")}
`;
        const vector = await createEmbedding(textForEmbedding);
        const pineconeId = `book-${book._id}`;

        // 3) Upsert to Pinecone
        await upsertBookEmbedding({
          pineconeId,
          vector,
          metadata: {
            bookId: book._id.toString(),
            title: book.title,
            authorName: book.authorName,
            genre: book.genre,
            status: book.status
          }
        });

        book.pineconeId = pineconeId;
        await book.save();
        console.log(`   Successfully indexed: "${book.title}"`);
      } catch (err) {
        console.error(`   Error indexing ${book.title}:`, err.message);
      }
    }

    console.log("Re-indexing complete!");
    await mongoose.connection.close();
  } catch (error) {
    console.error("Global Re-indexing Error:", error);
  }
}

reindex();
