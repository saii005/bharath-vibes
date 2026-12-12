const { before, after, beforeEach } = require('node:test');
const { setupTestDB, teardownTestDB, clearDatabase } = require('./testHelper');

before(async () => {
  console.log('\n--- Setting up Test Database Environment ---');
  await setupTestDB();
  console.log('--- Connected to Test Database ---\n');
});

beforeEach(async () => {
  await clearDatabase();
});

after(async () => {
  console.log('\n--- Tearing down Test Database Environment ---');
  await teardownTestDB();
  console.log('--- Test Environment Cleaned Up ---\n');
});

// Import test suites
require('./auth.test');
require('./upload.test');
require('./kid.test');
require('./parent.test');
require('./teacher.test');
require('./messages.test');
require('./billing.test');
require('./extras.test');
