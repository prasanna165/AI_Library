const path = require("path");
const mongoose = require("mongoose");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

// Import Book model - assuming it's in ../models/Book
const Book = require("../models/Book");

async function approveAllBooks() {
   try {
      console.log("Connecting to MongoDB...");
      // Using explicit URI if process.env fails from script folder
      const uri = process.env.MONGO_URI;
      if (!uri) throw new Error("MONGO_URI not found in environment");

      await mongoose.connect(uri);
      console.log("✅ Connected to MongoDB.");

      const result = await Book.updateMany(
         { status: { $ne: "approved" } },
         { $set: { status: "approved" } }
      );

      console.log(`✅ Success! Updated ${result.modifiedCount} books to 'approved' status.`);
      console.log(`Total books processed: ${result.matchedCount}`);

   } catch (error) {
      console.error("❌ Error approving books:", error.message);
   } finally {
      await mongoose.connection.close();
      console.log("Disconnected from MongoDB.");
      process.exit(0);
   }
}

approveAllBooks();
