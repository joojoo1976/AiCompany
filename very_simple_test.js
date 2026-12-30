const fs = require('fs');
const path = require('path');

const inboxDir = path.join(__dirname, 'inbox');
const outboxDir = path.join(__dirname, 'outbox');

fs.mkdirSync(inboxDir, { recursive: true });
fs.mkdirSync(outboxDir, { recursive: true });

const taskFile = path.join(inboxDir, 'test.txt');
fs.writeFileSync(taskFile, 'test content');

fs.renameSync(taskFile, path.join(outboxDir, 'test.txt'));

console.log('Test completed');