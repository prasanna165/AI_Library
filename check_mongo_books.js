const mongoose = require("mongoose");
const dotenv = require("dotenv");
const Book = require("./models/Book");

dotenv.config();

async function checkBooks() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    const books = await Book.find({});
    console.log(`Total books: ${books.length}`);

    books.forEach((book, i) => {
      console.log(`${i+1}. Title: ${book.title}`);
      console.log(`   Status: ${book.status}`);
      console.log(`   PineconeId: ${book.pineconeId || "NONE"}`);
      console.log(`   Summary Length: ${book.summary ? book.summary.length : 0}`);
      console.log(`   Mood Tags: [${(book.moodTags || []).join(", ")}]`);
      console.log('---');
    });

    await mongoose.connection.close();
  } catch (err) {
    console.error("Error:", err);
  }
}

checkBooks();
