const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
dotenv.config();

const User = require('./models/User');

const generate = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const admin = await User.findOne({ role: 'admin' });
        if (!admin) {
            console.error('No admin user found');
            process.exit(1);
        }
        const token = jwt.sign({ id: admin._id }, process.env.JWT_SECRET, { expiresIn: '1d' });
        const fs = require('fs');
        fs.writeFileSync('TOKEN.txt', token);
        console.log('TOKEN saved to TOKEN.txt');
        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

generate();
