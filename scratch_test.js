const path = require('path');
const fs = require('fs');

const serverPath = path.resolve('server.js');
const configPath = path.resolve('config', 'db.js');

console.log('Server path:', serverPath);
console.log('Config path:', configPath);
console.log('Config exists:', fs.existsSync(configPath));

try {
    require('./config/db');
    console.log('Successfully required ./config/db');
} catch (err) {
    console.error('Failed to require ./config/db:', err.message);
}
