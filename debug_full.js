const mongoose = require("mongoose");
const dotenv = require("dotenv");
dotenv.config();

const Book = require("./models/Book");
const User = require("./models/user");

const test = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("DB Connected");

        console.log("Testing getPendingBooks logic...");
        const pending = await Book.find({ status: "pending" });
        console.log("Pending books:", pending.length);

        console.log("Testing getAdminDashboardStats logic...");
        const totalBooks = await Book.countDocuments();
        const approvedBooks = await Book.countDocuments({ status: "approved" });
        const pendingBooks = await Book.countDocuments({ status: "pending" });
        const totalAuthors = await User.countDocuments({ role: "author" });
        const totalReaders = await User.countDocuments({ role: "reader" });
        const totalAdmins = await User.countDocuments({ role: "admin" });
        console.log("Stats:", { totalBooks, approvedBooks, pendingBooks, totalAuthors, totalReaders, totalAdmins });

        console.log("Testing getAllUsers logic...");
        const users = await User.find({}, "-password");
        console.log("Total users:", users.length);
        const usersWithCounts = await Promise.all(users.map(async (user) => {
            const booksCount = await Book.countDocuments({ uploadedBy: user._id });
            return { ...user.toObject(), booksCount };
        }));
        console.log("Users with counts successfully processed.");

        process.exit(0);
    } catch (error) {
        console.error("DEBUG FAILED:");
        console.error(error);
        process.exit(1);
    }
};

test();
