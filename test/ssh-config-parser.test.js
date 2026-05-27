import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { lookupSshConfig } from '../build/utils/ssh-config-parser.js';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const fixturesDir = path.join(__dirname, 'fixtures');

describe('SSH Config Parser', () => {
  let testConfigPath;
  let testConfigWithIncludePath;
  let includedConfigPath;
  let originalHome;

  before(() => {
    originalHome = process.env.HOME;
    if (!fs.existsSync(fixturesDir)) {
      fs.mkdirSync(fixturesDir, { recursive: true });
    }

    testConfigPath = path.join(fixturesDir, 'ssh-config-basic');
    testConfigWithIncludePath = path.join(fixturesDir, 'ssh-config-include');
    includedConfigPath = path.join(fixturesDir, 'ssh-config-included');

    // Basic test configuration
    fs.writeFileSync(testConfigPath, [
      '# Multiple alias test',
      'Host dev staging',
      '    HostName 192.168.1.100',
      '    Port 2222',
      '    User devuser',
      '    IdentityFile ~/.ssh/dev_key',
      '',
      '# Single alias test',
      'Host prod',
      '    HostName 10.0.0.50',
      '    User produser',
      '    IdentityFile ~/.ssh/prod_key',
      '',
      '# Wildcard test',
      'Host *.example.com',
      '    User wildcarduser',
      '    Port 2200',
      '',
      '# Global default value',
      'Host *',
      '    Port 22',
      '    User defaultuser',
    ].join('\n'));

    // Included config file
    fs.writeFileSync(includedConfigPath, [
      'Host included-host',
      '    HostName 172.16.0.1',
      '    Port 3333',
      '    User includeduser',
    ].join('\n'));

    // Config file with Include directive
    fs.writeFileSync(testConfigWithIncludePath, [
      `Include ${includedConfigPath}`,
      '',
      'Host main-host',
      '    HostName 192.168.1.1',
      '    User mainuser',
      '',
      'Host *',
      '    Port 22',
    ].join('\n'));
  });

  after(() => {
    process.env.HOME = originalHome;
    try {
      fs.unlinkSync(testConfigPath);
      fs.unlinkSync(testConfigWithIncludePath);
      fs.unlinkSync(includedConfigPath);
    } catch (err) {
      // ignore cleanup errors
    }
  });

  describe('Basic functionality', () => {
    it('should correctly parse a single Host alias', () => {
      const config = lookupSshConfig('prod', testConfigPath);
      assert.ok(config, 'should return a non-null config');
      assert.strictEqual(config.hostName, '10.0.0.50');
      assert.strictEqual(config.user, 'produser');
      assert.strictEqual(config.identityFile, path.join(os.homedir(), '.ssh', 'prod_key'));
      assert.strictEqual(config.port, 22); // fallback from Host *
    });

    it('should correctly parse a multi-alias Host line - dev', () => {
      const config = lookupSshConfig('dev', testConfigPath);
      assert.ok(config, 'should return a non-null config');
      assert.strictEqual(config.hostName, '192.168.1.100');
      assert.strictEqual(config.port, 2222);
      assert.strictEqual(config.user, 'devuser');
    });

    it('should correctly parse a multi-alias Host line - staging', () => {
      const config = lookupSshConfig('staging', testConfigPath);
      assert.ok(config, 'should return a non-null config');
      assert.strictEqual(config.hostName, '192.168.1.100');
      assert.strictEqual(config.port, 2222);
      assert.strictEqual(config.user, 'devuser');
    });

    it('should support wildcard matching', () => {
      const config = lookupSshConfig('server.example.com', testConfigPath);
      assert.ok(config, 'should return a non-null config');
      assert.strictEqual(config.user, 'wildcarduser');
      assert.strictEqual(config.port, 2200);
    });

    it('should use Host * as default value', () => {
      const config = lookupSshConfig('unknown-host', testConfigPath);
      assert.ok(config, 'should return a non-null config');
      assert.strictEqual(config.user, 'defaultuser');
      assert.strictEqual(config.port, 22);
      assert.strictEqual(config.hostName, undefined);
    });

    it('wildcard matching should escape regex special characters', () => {
      const tempConfig = path.join(fixturesDir, 'special-pattern-config');
      fs.writeFileSync(tempConfig, [
        'Host host[1]',
        '    User literaluser',
        '',
        'Host *',
        '    User defaultuser',
      ].join('\n'));

      const literalConfig = lookupSshConfig('host[1]', tempConfig);
      const regexLikeConfig = lookupSshConfig('host1', tempConfig);

      assert.ok(literalConfig);
      assert.strictEqual(literalConfig.user, 'literaluser');
      assert.ok(regexLikeConfig);
      assert.strictEqual(regexLikeConfig.user, 'defaultuser');

      fs.unlinkSync(tempConfig);
    });

    it('should support negation patterns in Host', () => {
      const tempConfig = path.join(fixturesDir, 'negated-pattern-config');
      fs.writeFileSync(tempConfig, [
        'Host *.example.com !blocked.example.com',
        '    User wildcarduser',
        '',
        'Host *',
        '    User defaultuser',
      ].join('\n'));

      const allowedConfig = lookupSshConfig('app.example.com', tempConfig);
      const blockedConfig = lookupSshConfig('blocked.example.com', tempConfig);

      assert.ok(allowedConfig);
      assert.strictEqual(allowedConfig.user, 'wildcarduser');
      assert.ok(blockedConfig);
      assert.strictEqual(blockedConfig.user, 'defaultuser');

      fs.unlinkSync(tempConfig);
    });
  });

  describe('Include directive', () => {
    it('should correctly handle the Include directive', () => {
      const config = lookupSshConfig('included-host', testConfigWithIncludePath);
      assert.ok(config, 'should return a non-null config');
      assert.strictEqual(config.hostName, '172.16.0.1');
      assert.strictEqual(config.port, 3333);
      assert.strictEqual(config.user, 'includeduser');
    });

    it('should continue parsing the main config file after Include', () => {
      const config = lookupSshConfig('main-host', testConfigWithIncludePath);
      assert.ok(config, 'should return a non-null config');
      assert.strictEqual(config.hostName, '192.168.1.1');
      assert.strictEqual(config.user, 'mainuser');
      assert.strictEqual(config.port, 22);
    });

    it('should silently skip non-existent Include files', () => {
      const tempConfig = path.join(fixturesDir, 'temp-include-config');
      fs.writeFileSync(tempConfig, [
        'Include /nonexistent/path/config',
        '',
        'Host test',
        '    HostName 1.2.3.4',
      ].join('\n'));

      const config = lookupSshConfig('test', tempConfig);
      assert.ok(config, 'should return a non-null config');
      assert.strictEqual(config.hostName, '1.2.3.4');

      fs.unlinkSync(tempConfig);
    });
  });

  describe('Edge cases', () => {
    it('should return null when the default config file does not exist', () => {
      const fakeHome = fs.mkdtempSync(path.join(fixturesDir, 'fake-home-'));
      process.env.HOME = fakeHome;

      try {
        const config = lookupSshConfig('any-host');
        assert.strictEqual(config, null);
      } finally {
        process.env.HOME = originalHome;
        fs.rmSync(fakeHome, { recursive: true, force: true });
      }
    });

    it('should throw an error when an explicitly specified config file does not exist', () => {
      assert.throws(() => {
        lookupSshConfig('any-host', '/nonexistent/config');
      }, /not found/);
    });

    it('should return null when no matching Host is found', () => {
      const tempConfig = path.join(fixturesDir, 'empty-config');
      fs.writeFileSync(tempConfig, '# Empty config\n');

      const config = lookupSshConfig('any-host', tempConfig);
      assert.strictEqual(config, null);

      fs.unlinkSync(tempConfig);
    });

    it('should correctly expand ~ paths', () => {
      const config = lookupSshConfig('dev', testConfigPath);
      assert.ok(config);
      assert.ok(config.identityFile.startsWith(os.homedir()));
      assert.ok(!config.identityFile.includes('~'));
    });

    it('should correctly handle comment lines', () => {
      const tempConfig = path.join(fixturesDir, 'comment-config');
      fs.writeFileSync(tempConfig, [
        '# This is a comment',
        'Host test',
        '    HostName 1.2.3.4 # inline comment',
        '    Port 2222',
      ].join('\n'));

      const config = lookupSshConfig('test', tempConfig);
      assert.ok(config);
      assert.strictEqual(config.hostName, '1.2.3.4');
      assert.strictEqual(config.port, 2222);

      fs.unlinkSync(tempConfig);
    });

    it('should correctly handle blank lines and indentation', () => {
      const tempConfig = path.join(fixturesDir, 'whitespace-config');
      fs.writeFileSync(tempConfig, [
        '',
        '  Host test  ',
        '    HostName   1.2.3.4  ',
        '',
        '    Port   2222  ',
        '',
      ].join('\n'));

      const config = lookupSshConfig('test', tempConfig);
      assert.ok(config);
      assert.strictEqual(config.hostName, '1.2.3.4');
      assert.strictEqual(config.port, 2222);

      fs.unlinkSync(tempConfig);
    });
  });

  describe('First-match-wins semantics', () => {
    it('should use the first matched value', () => {
      const tempConfig = path.join(fixturesDir, 'priority-config');
      fs.writeFileSync(tempConfig, [
        'Host test',
        '    Port 2222',
        '    User firstuser',
        '',
        'Host test',
        '    Port 3333',
        '    User seconduser',
        '',
        'Host *',
        '    Port 22',
      ].join('\n'));

      const config = lookupSshConfig('test', tempConfig);
      assert.ok(config);
      assert.strictEqual(config.port, 2222);
      assert.strictEqual(config.user, 'firstuser');

      fs.unlinkSync(tempConfig);
    });

    it('specific Host values should take priority over Host *', () => {
      const tempConfig = path.join(fixturesDir, 'specific-priority-config');
      fs.writeFileSync(tempConfig, [
        'Host specific',
        '    Port 2222',
        '',
        'Host *',
        '    Port 22',
        '    User globaluser',
      ].join('\n'));

      const config = lookupSshConfig('specific', tempConfig);
      assert.ok(config);
      assert.strictEqual(config.port, 2222); // from Host specific
      assert.strictEqual(config.user, 'globaluser'); // from Host *

      fs.unlinkSync(tempConfig);
    });
  });
});
