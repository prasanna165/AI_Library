const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const http = require('http');
const fs = require('fs');

const env = fs.readFileSync('./.env', 'utf8');
const mongoUri = env.match(/MONGO_URI=(.*)/)[1].trim();
const jwtSecret = env.match(/JWT_SECRET=(.*)/)[1].trim();

const BOOK_ID = '698428c185c74db55d540313';

const User = mongoose.model('User', new mongoose.Schema({ email: String, role: String, name: String }));

async function runTests() {
    try {
        await mongoose.connect(mongoUri);
        console.log('Connected to MongoDB');

        const roles = ['author', 'reader'];
        for (const role of roles) {
            const user = await User.findOne({ role });
            if (!user) {
                console.log(`No user found for role: ${role}`);
                continue;
            }
            console.log(`Testing with user: ${user.email} (ID: ${user._id}, Role: ${user.role})`);

            const token = jwt.sign({ id: user._id, role: user.role }, jwtSecret, { expiresIn: '1d' });
            const postData = JSON.stringify({
                rating: 5,
                comment: `Verification review from ${role} at ${new Date().toISOString()}`
            });

            await new Promise((resolve, reject) => {
                const options = {
                    hostname: 'localhost',
                    port: 5000,
                    path: `/api/books/${BOOK_ID}/reviews`,
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Content-Length': Buffer.byteLength(postData),
                        'Authorization': `Bearer ${token}`
                    }
                };

                const req = http.request(options, (res) => {
                    let data = '';
                    res.on('data', (chunk) => { data += chunk; });
                    res.on('end', () => {
                        console.log(`Status for ${role}: ${res.statusCode}`);
                        console.log(`Response for ${role}: ${data}`);
                        resolve();
                    });
                });

                req.on('error', (e) => {
                    console.error(`Error for ${role}: ${e.message}`);
                    reject(e);
                });

                req.write(postData);
                req.end();
            });
        }

        await mongoose.disconnect();
    } catch (err) {
        console.error('Tests failed:', err);
    }
}

runTests();
