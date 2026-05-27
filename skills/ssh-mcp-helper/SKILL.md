---
name: ssh-mcp-helper
description: Use when the user wants to install, configure, or add an ssh-mcp-server MCP connection (e.g. "Help me install ssh-mcp-server", "Configure SSH MCP for Cursor/Claude Code", "Add a remote host to an existing MCP setup", "How do I write the mcp.json for ssh-mcp-server"). The skill collects host, authentication, transport mode, and command restriction parameters through step-by-step Q&A and writes the generated mcpServers JSON snippet to the corresponding client configuration file.
---

# ssh-mcp-helper

## Overview

Helps users complete installation pre-checks and MCP client configuration for `@fangjunjie/ssh-mcp-server` through interactive Q&A. The skill itself **does not enter credentials on behalf of the user**; instead, it confirms each authentication method, connection parameter, and security policy one by one, ultimately producing a `mcpServers` JSON snippet that can be written directly into the MCP client configuration file.

**Core principle:** All enumerable options (MCP client type, authentication method, transport mode, yes/no toggles) must be presented via AskUserQuestion for the user to choose; only non-enumerable inputs (host, username, private key path, password, custom whitelist regex, etc.) may be asked as free-text questions.

## When to Use

- The user explicitly wants to install/configure/add ssh-mcp-server
- The user mentions adding an SSH MCP to Cursor / Claude Code / Cline / Continue or similar clients
- The user wants to append an SSH host to an existing `mcpServers` config
- The user asks "How do I write the mcp.json for ssh-mcp-server?"

## When NOT to Use

- The user wants to modify the ssh-mcp-server source code → edit the code directly, do not enter the wizard
- The user just wants to run an SSH command → call the existing ssh-mcp-server tool directly
- The user is asking about SSH protocol concepts → just explain, no need to run the workflow

## Workflow

```dot
digraph ssh_mcp_helper {
    "0. Pre-flight environment check" [shape=box];
    "1. Select MCP client" [shape=box];
    "2. Single vs. multiple hosts" [shape=diamond];
    "3. Select authentication method" [shape=box];
    "4. Ask for connection parameters" [shape=box];
    "5. Ask for advanced options" [shape=box];
    "6. Generate JSON snippet" [shape=box];
    "7. Merge and write config" [shape=box];
    "8. Prompt restart and verification" [shape=doublecircle];

    "0. Pre-flight environment check" -> "1. Select MCP client";
    "1. Select MCP client" -> "2. Single vs. multiple hosts";
    "2. Single vs. multiple hosts" -> "3. Select authentication method" [label="single"];
    "2. Single vs. multiple hosts" -> "3. Select authentication method" [label="multiple → write ssh-config.json"];
    "3. Select authentication method" -> "4. Ask for connection parameters";
    "4. Ask for connection parameters" -> "5. Ask for advanced options";
    "5. Ask for advanced options" -> "6. Generate JSON snippet";
    "6. Generate JSON snippet" -> "7. Merge and write config";
    "7. Merge and write config" -> "8. Prompt restart and verification";
}
```

### Step 0: Pre-flight Environment Check
- Run `node -v` and `npx --version` to confirm Node.js is installed (v18+ recommended)
- If missing, prompt the user to install Node.js before continuing

### Step 1: Select MCP Client (AskUserQuestion — choose one)

| Client | Default config location |
|---|---|
| Claude Code (global) | `mcpServers` field in `~/.claude.json` |
| Claude Code (project-level) | `.mcp.json` in the project root |
| Cursor | `~/.cursor/mcp.json` |
| Cline / Continue / Other | Ask the user to provide the specific path |

### Step 2: Single vs. Multiple Hosts (AskUserQuestion — choose one)
- **Single**: Use command-line arguments directly (`--host`, etc.)
- **Multiple**: Generate `ssh-config.json` and use `--config-file`

### Step 3: Select Authentication Method (AskUserQuestion — choose one)
- `password` — username + password
- `privateKey` — username + private key; follow up with AskUserQuestion to confirm whether a passphrase is needed
- `ssh-config` — reuse a Host alias from `~/.ssh/config` (only `--host <alias>` needed, `--ssh-config-file` optional)
- `ssh-agent` — use `--agent` pointing to a socket
- `2fa` — password + private key + keyboard-interactive, append `--try-keyboard`

### Step 4: Connection Parameters (free text)
- host / port / username (port=22 can be omitted)
- Based on the result of Step 3, ask for password, private key path, passphrase, agent socket, etc.

### Step 5: Advanced Options (ask each independently with AskUserQuestion yes/no)
1. SOCKS proxy: yes → ask for `--socksProxy` string
2. Command whitelist: yes → ask for comma-separated regex (**strongly recommended for production**)
3. Command blacklist: yes → ask for comma-separated regex
4. Command template: yes → ask for template containing `<command>` placeholder
5. Transport mode: default `exec`; if the user marks the target as a bastion/jump host, change to `shell` and ask for `--shell-ready-timeout`
6. Path whitelist: yes → ask for `--allowed-local-paths` / `--allowed-remote-paths`
7. Pre-connect on startup: yes → append `--pre-connect`

### Step 6: Generate JSON Snippet
Assembly rules:
- `command` is always `"npx"`
- First `args` element is `"-y"`, second is `"@fangjunjie/ssh-mcp-server"`
- **Each command-line argument and its value must be two separate elements in the args array** — never write `"--host 192.168.1.1"` as a single element
- Multi-connection scenario: write each connection into `ssh-config.json` (array or object format both work); the client config only needs `--config-file <absolute path>`

### Step 7: Merge and Write Config
- First use Read to read the target JSON config file
- Merge into the existing `mcpServers`; if a key with the same name exists, **use AskUserQuestion to let the user choose: overwrite / rename / cancel**
- Show the final snippet to the user for confirmation before writing
- Output the absolute path of the config file after writing

### Step 8: Wrap Up
- Prompt the user to restart the corresponding MCP client for the configuration to take effect
- Provide a verification method: call `list-servers`, or run `execute-command "whoami"` on the connection

## Quick Reference

| Scenario | Key parameters |
|---|---|
| Username + password | `--host --port --username --password` |
| Private key (with optional passphrase) | `--host --port --username --privateKey [--passphrase]` |
| Reuse ssh config alias | `--host <alias>` (+ optional `--ssh-config-file`) |
| SOCKS proxy | `--socksProxy socks://user:pwd@host:port` |
| Bastion host / jump server | `--transport-mode shell --shell-ready-timeout 15000` |
| Multiple connections | `--config-file /abs/path/ssh-config.json` |
| 2FA / MFA | `--try-keyboard` (combined with password + private key) |
| Command whitelist | `--whitelist "^ls( .*)?,^cat .*"` |
| Command blacklist | `--blacklist "^rm .*,^shutdown.*"` |
| Command template | `--command-template "su root -c '<command>'"` |
| Path whitelist | `--allowed-local-paths` / `--allowed-remote-paths` |

## Common Pitfalls

- ❌ Treating `"--host 192.168.1.1"` as a single args element → ✅ Split into two elements `"--host", "192.168.1.1"`
- ❌ Password contains `{ } = ,` characters but using legacy `--ssh "name=...,password=..."` format → ✅ Switch to `--config-file` or the JSON form of `--ssh`
- ❌ Trying to use `upload`/`download` in `shell` mode → SFTP is disabled in that mode, switch back to `exec`
- ❌ Directly overwriting a same-named key in the user's existing `mcpServers` → must read first, then merge, and explicitly confirm before overwriting
- ❌ Connecting directly to a production environment without configuring `--whitelist` / `--blacklist` → must proactively warn about security risks
- ❌ Pasting private key content into the config → the config should contain the **private key file path**; credentials stay local

## Output Examples

Simplest username + password scenario output:

```json
{
  "mcpServers": {
    "ssh-mcp-server": {
      "command": "npx",
      "args": [
        "-y",
        "@fangjunjie/ssh-mcp-server",
        "--host", "192.168.1.1",
        "--port", "22",
        "--username", "root",
        "--password", "pwd123456",
        "--whitelist", "^ls( .*)?,^cat .*"
      ]
    }
  }
}
```

Multi-connection scenario output — `ssh-config.json` + simplified client config:

```json
{
  "mcpServers": {
    "ssh-mcp-server": {
      "command": "npx",
      "args": ["-y", "@fangjunjie/ssh-mcp-server", "--config-file", "/abs/path/ssh-config.json"]
    }
  }
}
```
