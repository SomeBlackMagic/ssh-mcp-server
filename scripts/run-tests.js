#!/usr/bin/env node

/**
 * Test runner
 * Runs all tests using the Node.js built-in test framework
 */

import { execSync } from 'child_process';

console.log('🧪 Running tests...\n');

try {
  execSync('node scripts/build.js', {
    stdio: 'inherit',
    cwd: new URL('..', import.meta.url).pathname
  });
  execSync('node --test test/**/*.test.js', {
    stdio: 'inherit',
    cwd: new URL('..', import.meta.url).pathname
  });
} catch (err) {
  process.exit(1);
}
