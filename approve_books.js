const mongoose = require("mongoose");
const Book = require("./models/Book");
const dotenv = require("dotenv");

dotenv.config();

const approveBooks = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Connected to DB");

        const result = await Book.updateMany({}, { status: "approved" });
        console.log(`Updated ${result.modifiedCount} books to approved status.`);

        process.exit();
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

approveBooks();
