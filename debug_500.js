const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config();

const Book = require("./models/Book");

const test = async () => {
    try {
        console.log("Connecting to MongoDB...");
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Connected.");

        console.log("Fetching pending books...");
        const books = await Book.find({ status: "pending" }).sort({ createdAt: -1 });
        console.log("Success! Found:", books.length);
        process.exit(0);
    } catch (error) {
        console.error("FAILED with error:");
        console.error(error);
        process.exit(1);
    }
};

test();
