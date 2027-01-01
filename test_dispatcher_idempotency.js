const { createDispatcher } = require('./tools/lib/dispatcher');
const fs = require('fs');
const path = require('path');

// Create a temporary directory for testing
const testRoot = path.join(__dirname, 'test_dispatcher');
const root = path.join(testRoot, 'root');
const tasksDir = path.join(root, 'employees', 'task-dispatcher');
const inboxDir = path.join(tasksDir, 'inbox');
const outboxDir = path.join(tasksDir, 'outbox');
const memoryDir = path.join(tasksDir, 'memory');

fs.mkdirSync(root, { recursive: true });
fs.mkdirSync(tasksDir, { recursive: true });
fs.mkdirSync(inboxDir, { recursive: true });
fs.mkdirSync(outboxDir, { recursive: true });
fs.mkdirSync(memoryDir, { recursive: true });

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

// Create a dispatcher instance
const dispatcher = createDispatcher({
  root,
  logger: console,
  debounceMs: 250
});

// Start the dispatcher
dispatcher.start();

// Wait a moment for processing
setTimeout(() => {
  // Check if the file was processed (moved to outbox)
  const outboxFiles = fs.readdirSync(outboxDir);
  console.log('Outbox files after processing:', outboxFiles);
  
  // Stop dispatcher
  dispatcher.stop();
  console.log('Dispatcher stopped.');
}, 1000);