const { createDispatcher } = require('./tools/lib/dispatcher');
const fs = require('fs');
const path = require('path');

function runIdempotencyTest() {
  // Create test directory structure
  const testRoot = path.join(__dirname, 'idempotency_test');
  const root = path.join(testRoot, 'root');
  const tasksDir = path.join(root, 'employees', 'task-dispatcher');
  const inboxDir = path.join(tasksDir, 'inbox');
  const outboxDir = path.join(tasksDir, 'outbox');
  const memoryDir = path.join(tasksDir, 'memory');
  
  // Create directories
  [root, tasksDir, inboxDir, outboxDir, memoryDir].forEach(dir => {
    fs.mkdirSync(dir, { recursive: true });
  });
  
  // Create a test task file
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
  
  // Wait for initial processing
  setTimeout(() => {
    // Check if file was processed
    const outboxFiles = fs.readdirSync(outboxDir);
    console.log('Outbox files:', outboxFiles);
    
    // Check state records
    const state = dispatcher.getStatus();
    console.log('State counts:', state.counts);
    
    // Stop dispatcher
    dispatcher.stop();
    
    // Now test idempotency - restart dispatcher and check if file is processed again
    console.log('--- Testing idempotency after restart ---');
    dispatcher.start();
    
    setTimeout(() => {
      const outboxFilesAfterRestart = fs.readdirSync(outboxDir);
      console.log('Outbox files after restart:', outboxFilesAfterRestart);
      
      // The file should NOT be processed again - it should be skipped
      const testFileExistsInOutbox = outboxFilesAfterRestart.includes('test-123.md');
      console.log('File reprocessed after restart:', testFileExistsInOutbox ? 'YES' : 'NO');
      
      // The key test: the event count should not increase for this file
      // Since we can't directly count events, we'll check if the file is still in inbox
      const fileStillInInbox = fs.existsSync(taskFilePath);
      console.log('File still in inbox after restart:', fileStillInInbox ? 'YES' : 'NO');
      
      // Clean up
      dispatcher.stop();
      console.log('Idempotency test completed');
    }, 3000);
  }, 5000);
}

// Run the test
runIdempotencyTest();