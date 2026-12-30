const { createDispatcher } = require('./tools/lib/dispatcher');
const fs = require('fs');
const path = require('path');

// Create directories
const root = path.join(__dirname, 'test_root');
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

// Create dispatcher
const dispatcher = createDispatcher({
  root,
  logger: console,
  debounceMs: 250
});

// Start dispatcher
dispatcher.start();

// Wait for processing
setTimeout(() => {
  // Check if file was processed (moved to outbox)
  const outboxFiles = fs.readdirSync(outboxDir);
  console.log('Outbox files:', outboxFiles);
  
  // Check state records
  const state = require('./tools/lib/dispatcher').createDispatcher({
    root,
    logger: console
  }).getStatus();
  console.log('State counts:', state.counts);
  
  dispatcher.stop();
  console.log('Test completed');
}, 2000);