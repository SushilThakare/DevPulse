/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  transform: {
    // ts-jest does not support TypeScript 7 yet, so use SWC (fast, no type-checking).
    '^.+\\.ts$': [
      '@swc/jest',
      { jsc: { target: 'es2022', parser: { syntax: 'typescript' } } },
    ],
  },
  testTimeout: 30_000,
  clearMocks: true,
  // ioredis closes sockets asynchronously in a way Jest sometimes still counts
  // as an open handle; the app itself exits cleanly (verified separately).
  forceExit: true,
  // Tests share one local Redis and the dev database, so they must run serially.
  maxWorkers: 1,
};
