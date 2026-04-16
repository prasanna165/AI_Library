const mongoose = require("mongoose");
const dotenv = require("dotenv");
dotenv.config();

const User = require("./models/User");

const test = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const users = await User.find({});
        console.log("Users and Roles:");
        users.forEach(u => console.log(`- ${u.name}: ${u.role} (${u.email})`));
        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

test();
