const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const Book = require('./models/Book');
const User = require('./models/User');

const create = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const author = await User.findOne({ role: 'author' });
        if (!author) {
            console.error('No author user found');
            process.exit(1);
        }
        await Book.create({
            title: 'TEST PENDING BOOK',
            description: 'TEST DESC',
            authorName: author.name,
            genre: 'TEST',
            pdfUrl: 'test.pdf',
            coverImageUrl: 'test.jpg',
            uploadedBy: author._id,
            status: 'pending'
        });
        console.log('Pending book created');
        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

create();
