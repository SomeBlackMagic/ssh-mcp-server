# Test Documentation

This project uses the Node.js built-in test framework for unit and integration tests.

## Test Structure

```
test/
├── ssh-config-parser.test.js      # SSH config parser tests
├── command-line-parser.test.js    # Command-line argument parser tests
├── ssh-connection-manager.test.js # SSH connection manager tests
├── integration.test.js            # Integration tests
└── fixtures/                      # Test data (auto-generated)
```

## Running Tests

### Run all tests

```bash
npm test
```

### Watch mode (for development)

```bash
npm run test:watch
```

Watch mode automatically reruns tests when files change.

### Run a single test file

```bash
node --test test/ssh-config-parser.test.js
```

## Test Coverage

### 1. SSH Config Parser Tests

Tests for `src/utils/ssh-config-parser.ts`:

- ✅ Basic Host alias parsing
- ✅ Multi-alias Host lines (`Host a b c`)
- ✅ Wildcard matching (`Host *.example.com`)
- ✅ `Host *` default value fallback
- ✅ `Include` directive support
- ✅ Path expansion (`~` and relative paths)
- ✅ First-match-wins semantics
- ✅ Error handling (file not found, etc.)

### 2. Command Line Parser Tests

Tests for `src/cli/command-line-parser.ts`:

- ✅ JSON config file parsing (object and array formats)
- ✅ `--ssh` argument parsing (JSON and legacy formats)
- ✅ Single-connection mode (command-line and positional arguments)
- ✅ SSH config integration
- ✅ Argument priority (command-line > SSH config)
- ✅ Command whitelist and blacklist
- ✅ Other options (`--pty`, `--pre-connect`, `--socksProxy`)
- ✅ Error handling

### 3. SSH Connection Manager Tests

Tests for `src/services/ssh-connection-manager.ts`:

- ✅ Config management (initialization, retrieval)
- ✅ Command validation (whitelist, blacklist, regex)
- ✅ Connection state management
- ✅ Multi-server support

### 4. Integration Tests

End-to-end tests for complete workflows:

- ✅ Full flow from command-line arguments to connection manager
- ✅ Full flow from SSH config to connection manager
- ✅ Multi-server configuration scenarios
- ✅ Error handling (invalid config, missing fields, etc.)

## Writing New Tests

### Test file naming

Test files should end with `.test.js` and be placed in the `test/` directory.

### Test example

```javascript
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';

describe('Feature module name', () => {
  before(() => {
    // Setup before tests
  });

  after(() => {
    // Cleanup after tests
  });

  describe('Sub-feature', () => {
    it('should do something', () => {
      // Test code
      assert.strictEqual(1 + 1, 2);
    });

    it('should handle error cases', () => {
      assert.throws(() => {
        throw new Error('test error');
      }, /test error/);
    });
  });
});
```

## Test Best Practices

1. **Independence**: Each test should run independently, not relying on the state of other tests
2. **Cleanup**: Use `after` hooks to clean up temporary files and resources created by tests
3. **Descriptive**: Test names should clearly describe what is being tested
4. **Cover edge cases**: Test normal cases, boundary cases, and error cases
5. **Use fixtures**: Place test data in the `test/fixtures/` directory

## CI/CD Integration

Tests can be easily integrated into CI/CD pipelines:

```yaml
# GitHub Actions example
- name: Run tests
  run: npm test
```

## Debugging Tests

### Using the Node.js debugger

```bash
node --inspect-brk --test test/ssh-config-parser.test.js
```

Then open `chrome://inspect` in Chrome to debug.

### View detailed output

```bash
node --test --test-reporter=tap test/**/*.test.js
```

## Common Questions

### Q: Tests fail but there's no detailed error message?

A: Use `--test-reporter=spec` to see detailed output:

```bash
node --test --test-reporter=spec test/**/*.test.js
```

### Q: How do I skip a test?

A: Use `it.skip()`:

```javascript
it.skip('temporarily skipped test', () => {
  // test code
});
```

### Q: How do I run only one test?

A: Use `it.only()`:

```javascript
it.only('only run this test', () => {
  // test code
});
```

## Contributing Guidelines

When submitting a PR, please ensure:

1. All tests pass: `npm test`
2. New features have corresponding tests
3. Tests cover both normal and edge cases
4. Code compiles successfully: `npm run build`
