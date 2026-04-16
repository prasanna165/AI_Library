const mongoose = require("mongoose");
const Book = require("./models/Book");
const dotenv = require("dotenv");

dotenv.config();

const checkBooks = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Connected to DB");

        const books = await Book.find({});
        console.log(`Found ${books.length} books.`);
        books.forEach(b => {
            console.log(`- Title: ${b.title}, Status: ${b.status}`);
        });

        process.exit();
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

checkBooks();
