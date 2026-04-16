const mongoose = require("mongoose");
const User = require("./models/User");
const fs = require("fs");
const dotenv = require("dotenv");

dotenv.config();

const checkUsers = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const users = await User.find({});
        let output = "";
        users.forEach(u => {
            output += `NAME: ${u.name} | EMAIL: ${u.email} | ROLE: ${u.role}\n`;
        });
        fs.writeFileSync("user_list.txt", output);
        process.exit();
    } catch (error) {
        process.exit(1);
    }
};

checkUsers();
