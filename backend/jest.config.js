export default {
  testEnvironment: 'node',
  // Native ESM — no Babel transform. Run via the npm "test" script which sets
  // --experimental-vm-modules.
  transform: {},
  testMatch: ['**/tests/**/*.test.js'],
  // Integration tests open DB/Redis connections; give them room and run serially.
  testTimeout: 20000,
};
