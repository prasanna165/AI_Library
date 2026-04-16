const http = require('http');
const fs = require('fs');
const token = fs.readFileSync('TOKEN.txt', 'utf8').trim();

const options = {
  hostname: '127.0.0.1',
  port: 5000,
  path: '/api/books/pending',
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${token}`
  }
};

const req = http.request(options, (res) => {
  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => {
    console.log('STATUS:', res.statusCode);
    console.log('BODY:', data);
  });
});

req.on('error', (err) => {
  console.error('ERROR:', err.message);
});

req.end();
