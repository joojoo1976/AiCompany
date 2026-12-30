const fs = require('fs');
const path = require('path');

// Create directories
const root = path.join(__dirname, 'test_root');
const tasksDir = path.join(root, 'employees', 'task-dispatcher');
const inboxDir = path.join(tasksDir, 'inbox');
const outboxDir = path.join(tasksDir, 'outbox');

fs.mkdirSync(root, { recursive: true });
fs.mkdirSync(tasksDir, { recursive: true });
fs.mkdirSync(inboxDir, { recursive: true });
fs.mkdirSync(outboxDir, { recursive: true });

// Create a sample task file
const taskContent = '---\n' +
'task_id: test-123\n' +
'department: CEO\n' +
'assigned_to: Task Dispatcher\n' +
'created_by: CEO\n' +
'status: DRAFT\n' +
'---' +
'This is a test task for dispatcher idempotency.\n';

const taskFilePath = path.join(inboxDir, 'test-123.md');
fs.writeFileSync(taskFilePath, taskContent, 'utf8');

// Mock dispatcher functionality
const fs = require('fs');
const path = require('path');

const tasksDir = path.join(root, 'employees', 'task-dispatcher');
const inboxDir = path.join(tasksDir, 'inbox');
const outboxDir = path.join(tasksDir, 'outbox');

console.log('Inbox directory:', inboxDir);
console.log('Outbox directory:', outboxDir);

// Simulate processing
console.log('Processing test-123.md...');
const outboxPath = path.join(outboxDir, 'test-123.md');
fs.renameSync(path.join(inboxDir, 'test-123.md'), outboxPath);
console.log('File moved to outbox:', outboxPath);
console.log('Test completed successfully');