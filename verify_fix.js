const jwt = require('jsonwebtoken');
const http = require('http');
const fs = require('fs');

const env = fs.readFileSync('./.env', 'utf8');
const jwtSecret = env.match(/JWT_SECRET=(.*)/)[1].trim();

const BOOK_ID = '698428c185c74db55d540313';

const generateToken = (id, role) => {
    return jwt.sign({ id, role }, jwtSecret, { expiresIn: '1d' });
};

function testReview(role, userId) {
    return new Promise((resolve, reject) => {
        console.log(`Testing review submission for role: ${role}`);
        const token = generateToken(userId, role);
        const postData = JSON.stringify({
            rating: 5,
            comment: `Test review from ${role} role at ${new Date().toISOString()}`
        });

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

async function runTests() {
    try {
        // Author ID: 6982d0dcb631b790d5402a11
        // Reader ID: 6982d052b631b790d5402a5c
        await testReview('author', '6982d0dcb631b790d5402a11');
        await testReview('reader', '6982d052b631b790d5402a5c');
    } catch (err) {
        console.error('Tests failed:', err);
    }
}

runTests();
