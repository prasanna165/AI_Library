const mongoose = require("mongoose");
const dotenv = require("dotenv");
dotenv.config();

const Book = require("./models/Book");

const audit = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const books = await Book.find({});
        console.log(`Total books: ${books.length}`);
        books.forEach(b => {
            if (!b.uploadedBy) {
                console.log(`- MISSING uploadedBy: ${b.title} (${b._id})`);
            }
            if (!b.status) {
                console.log(`- MISSING status: ${b.title} (${b._id})`);
            }
        });
        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

audit();
