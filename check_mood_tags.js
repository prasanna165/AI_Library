const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");
const Book = require("./models/Book");

dotenv.config();

const checkMoodTags = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Connected to MongoDB");

        const books = await Book.find({ status: "approved" });
        console.log(`Found ${books.length} approved books.`);

        const allTags = new Set();
        books.forEach(book => {
            if (book.moodTags && book.moodTags.length > 0) {
                console.log(`Book: "${book.title}" Tags: [${book.moodTags.join(", ")}]`);
                book.moodTags.forEach(tag => allTags.add(tag));
            }
        });

        console.log("\nUnique Mood Tags in DB:", Array.from(allTags));

        await mongoose.connection.close();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

checkMoodTags();
