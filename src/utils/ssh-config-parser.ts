import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

interface SshConfigEntry {
  hostName?: string;
  user?: string;
  port?: number;
  identityFile?: string;
}

interface HostBlock {
  patterns: string[];
  config: Map<string, string>;
}

/**
 * Look up the configuration for a given host alias in the SSH config file.
 * @param hostAlias Host alias to look up
 * @param configFilePath Path to the config file, defaults to ~/.ssh/config
 * @returns Parsed config entry, or null if not found
 */
export function lookupSshConfig(
  hostAlias: string,
  configFilePath?: string
): SshConfigEntry | null {
  const configPath = configFilePath || path.join(os.homedir(), '.ssh', 'config');

  // Silently return null when default path does not exist
  if (!configFilePath && !fs.existsSync(configPath)) {
    return null;
  }

  // Throw when explicitly specified path does not exist
  if (configFilePath && !fs.existsSync(configPath)) {
    throw new Error(`SSH config file not found: ${configPath}`);
  }

  const blocks = parseConfigFile(configPath, new Set());
  return matchHost(hostAlias, blocks);
}

/**
 * Parse SSH config file
 */
function parseConfigFile(filePath: string, visited: Set<string>): HostBlock[] {
  // Prevent circular references
  const realPath = fs.realpathSync(filePath);
  if (visited.has(realPath)) {
    return [];
  }
  visited.add(realPath);

  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  const blocks: HostBlock[] = [];
  let currentBlock: HostBlock | null = null;

  for (let line of lines) {
    // Remove comments and trim whitespace
    const commentIndex = line.indexOf('#');
    if (commentIndex !== -1) {
      line = line.substring(0, commentIndex);
    }
    line = line.trim();

    if (!line) continue;

    // Parse Include directive
    if (line.toLowerCase().startsWith('include ')) {
      if (currentBlock) {
        blocks.push(currentBlock);
        currentBlock = null;
      }
      const pattern = line.substring(8).trim();
      const includePaths = expandIncludePath(pattern, path.dirname(filePath));
      for (const includePath of includePaths) {
        if (fs.existsSync(includePath)) {
          blocks.push(...parseConfigFile(includePath, visited));
        }
      }
      continue;
    }

    // Parse Host line
    if (line.toLowerCase().startsWith('host ')) {
      if (currentBlock) {
        blocks.push(currentBlock);
      }
      const hostPatterns = line.substring(5).trim().split(/\s+/);
      currentBlock = {
        patterns: hostPatterns,
        config: new Map()
      };
      continue;
    }

    // Parse config entry
    if (!currentBlock) {
      currentBlock = {
        patterns: ['*'],
        config: new Map()
      };
    }

    const spaceIndex = line.search(/\s/);
    if (spaceIndex !== -1) {
      const key = line.substring(0, spaceIndex).toLowerCase();
      const value = line.substring(spaceIndex + 1).trim();

      // Only store the first occurrence of each value (SSH first-match-wins)
      if (!currentBlock.config.has(key)) {
        currentBlock.config.set(key, value);
      }
    }
  }

  if (currentBlock) {
    blocks.push(currentBlock);
  }

  return blocks;
}

/**
 * Expand Include path (supports ~ and wildcards)
 */
function expandIncludePath(pattern: string, baseDir: string): string[] {
  // Expand ~
  if (pattern.startsWith('~/')) {
    pattern = path.join(os.homedir(), pattern.substring(2));
  } else if (pattern.startsWith('~')) {
    // ~user form is not supported, return empty
    return [];
  } else if (!path.isAbsolute(pattern)) {
    // Relative paths are relative to the config file's directory
    pattern = path.join(baseDir, pattern);
  }

  // Use glob to expand wildcards
  try {
    // Node.js 22+ supports fs.globSync
    if (typeof fs.globSync === 'function') {
      return fs.globSync(pattern);
    }
  } catch (e) {
    // Silently skip on glob failure
  }

  // Fallback: return directly when no wildcards present
  if (!pattern.includes('*') && !pattern.includes('?')) {
    return [pattern];
  }

  return [];
}

/**
 * Match host alias
 */
function matchHost(hostAlias: string, blocks: HostBlock[]): SshConfigEntry | null {
  const result: SshConfigEntry = {};

  for (const block of blocks) {
    const matched = hostBlockMatches(hostAlias, block.patterns);

    if (!matched) continue;

    // first-match-wins: only take the first matched value
    if (!result.hostName && block.config.has('hostname')) {
      result.hostName = block.config.get('hostname');
    }
    if (!result.user && block.config.has('user')) {
      result.user = block.config.get('user');
    }
    if (!result.port && block.config.has('port')) {
      const portStr = block.config.get('port');
      const portNum = parseInt(portStr!, 10);
      if (!isNaN(portNum)) {
        result.port = portNum;
      }
    }
    if (!result.identityFile && block.config.has('identityfile')) {
      result.identityFile = expandTilde(block.config.get('identityfile')!);
    }
  }

  return Object.keys(result).length > 0 ? result : null;
}

function hostBlockMatches(hostAlias: string, patterns: string[]): boolean {
  let positiveMatch = false;

  for (const pattern of patterns) {
    const isNegated = pattern.startsWith('!');
    const patternBody = isNegated ? pattern.slice(1) : pattern;
    if (!patternBody) {
      continue;
    }

    if (hostPatternMatches(hostAlias, patternBody)) {
      if (isNegated) {
        return false;
      }
      positiveMatch = true;
    }
  }

  return positiveMatch;
}

function hostPatternMatches(hostAlias: string, pattern: string): boolean {
  if (pattern === '*') {
    return true;
  }

  const regexSource = pattern
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*')
    .replace(/\?/g, '.');

  return new RegExp(`^${regexSource}$`).test(hostAlias);
}

/**
 * Expand ~ in path
 */
function expandTilde(filePath: string): string {
  if (filePath.startsWith('~/')) {
    return path.join(os.homedir(), filePath.substring(2));
  }
  if (filePath === '~') {
    return os.homedir();
  }
  return filePath;
}
