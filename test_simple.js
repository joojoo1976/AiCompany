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

// Mock the dispatcher functions we need
const createDispatcher = () => {
  let running = false;
  let watcher = null;
  let watcherError = null;
  const timers = new Map();
  
  function loadOrInitState() {
    // Mock state
    const state = {
      version: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      initializedFromPreexistingInbox: true,
      legacySkippedCount: 0,
      records: {}
    };
    return state;
  }
  
  function processFile(fileName) {
    if (!running) return { action: 'stopped' };
    if (typeof fileName !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9-]*\.md$/.test(fileName)) {
      console.error('Ignoring unsafe filename:', fileName);
      return { action: 'ignored', reason: 'unsafe_filename' };
    }
    
    const taskId = fileName.slice(0, -3);
    const fullPath = path.join(inboxDir, fileName);
    
    // Mock state check
    const existing = state.records[taskId];
    if (existing && ['dispatched', 'legacy_skipped'].includes(existing.status)) {
      console.log('Duplicate suppressed for', fileName);
      return { action: 'duplicate_suppressed', status: existing.status };
    }
    if (existing && existing.status === 'rejected') {
      console.log('Duplicate suppressed (rejected) for', fileName);
      return { action: 'duplicate_suppressed', status: 'rejected' };
    }
    if (!fs.existsSync(fullPath)) {
      console.error('File missing:', fullPath);
      return { action: 'missing_file' };
    }
    
    // Simulate processing
    console.log('Processing', fileName);
    // Move file to outbox to simulate successful processing
    const outboxPath = path.join(outboxDir, fileName);
    fs.renameSync(fullPath, outboxPath);
    console.log('File moved to outbox:', outboxPath);
    return { action: 'dispatched', taskId };
  }
  
  function scheduleFile(fileName) {
    if (!running) return;
    if (typeof fileName !== 'string' || !fileName.toLowerCase().endsWith('.md')) return;
    if (timers.has(fileName)) clearTimeout(timers.get(fileName));
    const timer = setTimeout(() => {
      timers.delete(fileName);
      try {
        processFile(fileName);
      } catch (e) {
        console.error('Error processing', fileName, ':', e.message);
      }
    }, 250);
    timers.set(fileName, timer);
  }
  
  function start() {
    if (running) return { started: false, reason: 'already_running' };
    const state = loadOrInitState();
    // Clean up dispatched files
    const inboxFiles = fs.readdirSync(inboxDir).filter(name => name.toLowerCase().endsWith('.md'));
    for (const fileName of inboxFiles) {
      const taskId = fileName.replace(/\.md$/i, '');
      const record = state.records[taskId];
      if (record && record.status === 'dispatched') {
        const outboxDir = path.join(tasksDir, 'outbox');
        fs.mkdirSync(outboxDir, { recursive: true });
        const outboxPath = path.join(outboxDir, fileName);
        try {
          fs.renameSync(path.join(inboxDir, fileName), outboxPath);
        } catch (e) {
          console.warn('Could not move dispatched file', fileName, ':', e.message);
        }
      }
    }
    running = true;
    watcherError = null;
    try {
      watcher = fs.watch(inboxDir, { recursive: false }, (eventType, filename) => {
        if (eventType === 'rename' || eventType === 'change') {
          if (filename) {
            const name = String(filename);
            if (name.toLowerCase().endsWith('.md')) scheduleFile(name);
          }
        }
      });
      watcher.on('error', (error) => {
        watcherError = error.message;
        console.error('Watcher error:', error.message);
      });
    } catch (error) {
      running = false;
      watcherError = error.message;
      console.error('Could not watch inbox:', error.message);
      throw error;
    }
    
    // Simulate existing files
    for (const name of fs.readdirSync(inboxDir)) {
      if (!name.toLowerCase().endsWith('.md')) continue;
      const taskId = name.replace(/\.md$/i, '');
      const existing = state.records[taskId];
      if (!existing) scheduleFile(name);
    }
    
    console.log('Dispatcher started, watching', inboxDir);
    running = true;
    return { started: true };
  }
  
  function stop() {
    running = false;
    for (const timer of timers.values()) clearTimeout(timer);
    timers.clear();
    if (watcher) {
      try { watcher.close(); } catch (_) {}
      watcher = null;
    }
    console.log('Dispatcher stopped');
  }
  
  return { start, stop };
};

const dispatcher = createDispatcher();

// Create directories and files for testing
const testRoot = path.join(__dirname, 'test_root');
const tasksDir = path.join(root, 'employees', 'task-dispatcher');
const inboxDir = path.join(tasksDir, 'inbox');
const outboxDir = path.join(tasksDir, 'outbox');
const memoryDir = path.join(tasksDir, 'memory');

fs.mkdirSync(root, { recursive: true });
fs.mkdirSync(tasksDir, { recursive: true });
fs.mkdirSync(inboxDir, { recursive: true });
fs.mkdirSync(outboxDir, { recursive: true });
fs.mkdirSync(memoryDir, { recursive: true });

// Start dispatcher
dispatcher.start();

// Simulate processing after delay
setTimeout(() => {
  console.log('Test completed, dispatcher stopped');
  dispatcher.stop();
};