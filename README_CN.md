# 🔐 ssh-mcp-server

An SSH-based MCP (Model Context Protocol) server that allows remote execution of SSH commands via the MCP protocol.

[English Document](README.md) | Chinese Document

## 📝 Project Introduction

ssh-mcp-server is a bridge tool that allows AI assistants and other MCP-protocol-compatible applications to execute remote SSH commands through a standardized interface. This enables AI assistants to securely operate remote servers, execute commands and retrieve results, without directly exposing SSH credentials to the AI model.

Welcome to join the WeChat exchange group "Agent・Skill・MCP Tech Community":

![wx_1.png](images/wx_1.png)

> Scan the QR code with WeChat and reply "join group".

## ✨ Feature Highlights

- **🔒 Secure Connection**: Supports multiple secure SSH connection methods, including password authentication and private key authentication (supports passphrase-protected keys)
- **🛡️ Command Security Control**: Precisely control the range of executable commands through flexible whitelist/blacklist mechanisms, preventing dangerous operations
- **🔄 Standardized Interface**: Complies with MCP protocol specifications, seamlessly integrating with AI assistants that support the protocol
- **🚇 Dual Transport Modes**: Supports both `exec` and `shell` transports, compatible with direct host connections and bastion/jump server scenarios
- **📂 File Transfer**: Supports bidirectional file transfer, upload local files to the server or download files from the server
- **🔑 Credential Isolation**: SSH credentials are managed entirely locally and are never exposed to the AI model, enhancing security
- **🚀 Ready to Use**: Can be run directly with NPX without global installation, convenient and fast

## 📦 Open Source Repository

GitHub: [https://github.com/classfang/ssh-mcp-server](https://github.com/classfang/ssh-mcp-server)

NPM: [https://www.npmjs.com/package/@fangjunjie/ssh-mcp-server](https://www.npmjs.com/package/@fangjunjie/ssh-mcp-server)

## 🛠️ Tool List

| Tool | Name | Description |
|---------|-----------|----------|
| execute-command | Command Execution Tool | Execute SSH commands on remote servers and retrieve results |
| upload | File Upload Tool | Upload local files to a specified location on the remote server |
| download | File Download Tool | Download files from the remote server to a specified local location |
| list-servers | Server List Tool | List all available SSH server configurations |

## 📚 Usage

### 0. 🤖 Quick Configuration via AI Skill (Recommended)

If you use an AI coding assistant that supports skills (such as Claude Code), you can use the built-in **ssh-mcp-helper** skill to complete installation and configuration through interactive Q&A, without manually editing JSON files.

**How to use:**

1. Install the skill from the `skills/` directory of this repository
2. Tell your AI assistant: "Help me configure ssh-mcp-server" or "Add an SSH MCP connection to Cursor"
3. The skill will guide you step by step: check Node.js environment → select MCP client → choose authentication method → collect connection parameters → generate and write configuration

This skill supports all scenarios described below (password, private key, SSH config reuse, SOCKS proxy, bastion hosts, multiple connections, 2FA, command restrictions, etc.) and automatically generates correctly formatted configurations.

---

The sections below are arranged from simple to complex. The simplest way to get started is to connect to a server with a username and password. Just copy the `mcp.json` configuration for your scenario into your MCP client.

> **⚠️ Important Note**: In the MCP configuration file, each command-line argument and its value must be separate elements in the `args` array. Do not join them with a space. For example, use `"--host", "192.168.1.1"` instead of `"--host 192.168.1.1"`.

### 1. 🔑 Username & Password (Simplest)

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
        "--password", "pwd123456"
      ]
    }
  }
}
```

### 2. 🔐 Username + Private Key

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
        "--privateKey", "~/.ssh/id_rsa"
      ]
    }
  }
}
```

### 3. 🔏 Private Key with Passphrase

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
        "--privateKey", "~/.ssh/id_rsa",
        "--passphrase", "pwd123456"
      ]
    }
  }
}
```

### 4. 📋 Reuse `~/.ssh/config`

If you have already configured host aliases in `~/.ssh/config`, the server will automatically read connection parameters from it, so you don't need to write them again in `mcp.json`.

```json
{
  "mcpServers": {
    "ssh-mcp-server": {
      "command": "npx",
      "args": [
        "-y",
        "@fangjunjie/ssh-mcp-server",
        "--host", "myserver"
      ]
    }
  }
}
```

Assuming your `~/.ssh/config` contains:

```
Host myserver
    HostName 192.168.1.1
    Port 22
    User root
    IdentityFile ~/.ssh/id_rsa
```

You can also specify a custom SSH config file path:

```json
{
  "mcpServers": {
    "ssh-mcp-server": {
      "command": "npx",
      "args": [
        "-y",
        "@fangjunjie/ssh-mcp-server",
        "--host", "myserver",
        "--ssh-config-file", "/path/to/custom/ssh_config"
      ]
    }
  }
}
```

**Note**: Command-line arguments take priority over SSH config values. For example, if you specify `--port 2222`, it will override the port in the SSH config.

### 5. 🌐 Connect via SOCKS Proxy

When the target host is only accessible through a SOCKS proxy:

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
        "--socksProxy", "socks://username:password@proxy-host:proxy-port"
      ]
    }
  }
}
```

### 6. 📝 Using Command Whitelist / Blacklist

Use `--whitelist` and `--blacklist` to restrict the range of commands the server is allowed to execute. Multiple patterns are separated by commas; each pattern is a regular expression. **Strongly recommended for production environments**.

Whitelist example (allow only read-only view commands):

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
        "--whitelist", "^ls( .*)?,^cat .*,^df.*"
      ]
    }
  }
}
```

Blacklist example (block dangerous commands):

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
        "--blacklist", "^rm .*,^shutdown.*,^reboot.*"
      ]
    }
  }
}
```

> Note: If both whitelist and blacklist are specified, the system first checks whether the command is in the whitelist, then checks whether it is in the blacklist. The command must pass both checks to be executed.

### 7. 🧩 Using Command Templates to Wrap Commands

`commandTemplate` wraps each executed command inside a template, suitable for switching users (`su`), running inside containers, or passing through a jump host. Use `<quotedCommand>` when the command is passed as a shell argument, and `<command>` for verbatim insertion; the template is applied **after the `cd` directory prefix is appended**, so the entire `cd ... && <actual command>` is wrapped.

```json
{
  "mcpServers": {
    "ssh-mcp-server": {
      "command": "npx",
      "args": [
        "-y",
        "@fangjunjie/ssh-mcp-server",
        "--host", "10.0.0.1",
        "--port", "22",
        "--username", "deploy",
        "--password", "xxx",
        "--command-template", "su root -c <quotedCommand>"
      ]
    }
  }
}
```

When executing `ls /app` with directory `/data`, the actual command sent is:

```
su root -c 'cd -- '\''/data'\'' && ls /app'
```

Other common templates:

```text
sudo bash -c <quotedCommand>
docker exec -i mycontainer sh -c <quotedCommand>
ssh jumphost <quotedCommand>
```

### 8. 🚇 Bastion Host / Jump Server (`transportMode: shell`)

`transportMode` defaults to `exec`. Switch to `shell` in the following situations:

- SSH login succeeds, but `exec` command execution fails
- The remote end must wait for login banner, profile, or environment initialization before commands can run normally
- The connection target is essentially a bastion host or a device that only exposes an interactive shell

Differences:

- `exec`: Supports `execute-command`, `upload`, `download`
- `shell`: Commands are executed serially through a persistent shell session with an internal command queue; however, `upload` / `download` are **not supported** because SFTP is disabled in this mode

```json
{
  "mcpServers": {
    "ssh-mcp-server": {
      "command": "npx",
      "args": [
        "-y",
        "@fangjunjie/ssh-mcp-server",
        "--host", "bastion.example.com",
        "--port", "22",
        "--username", "ops",
        "--password", "pwd123456",
        "--transport-mode", "shell",
        "--shell-ready-timeout", "15000"
      ]
    }
  }
}
```

The per-connection default timeout in shell mode can also be overridden via `shellCommandTimeoutMs` in the JSON config file.

### 9. 🔐 Multi-Factor Authentication (2FA / MFA)

Enable `tryKeyboard` when the SSH server requires multi-factor authentication (password + private key + 2FA code). Password and private key are provided automatically; for non-password prompts, provide the verification code via the server-side environment variable `SSH_MCP_2FA_CODE` before connecting.

```json
{
  "mcpServers": {
    "ssh-mcp-server": {
      "command": "npx",
      "args": [
        "-y",
        "@fangjunjie/ssh-mcp-server",
        "--host", "example.com",
        "--port", "22",
        "--username", "user",
        "--password", "your_password",
        "--privateKey", "/path/to/key",
        "--try-keyboard"
      ]
    }
  }
}
```

**Authentication flow:**
1. Private key authentication (if provided)
2. Password authentication (if provided)
3. Keyboard-interactive authentication provides the 2FA code via `SSH_MCP_2FA_CODE`

### 10. 🧩 Multiple SSH Connection Configuration

When you need to manage multiple SSH targets within the same MCP server, name each connection and select them via `connectionName` when calling. There are three configuration methods:

#### 📄 Method 1: Using a Configuration File (Recommended)

Create a JSON configuration file (e.g. `ssh-config.json`):

**Array format:**

```json
[
  {
    "name": "dev",
    "host": "1.2.3.4",
    "port": 22,
    "username": "alice",
    "password": "{abc=P100s0}",
    "socksProxy": "socks://127.0.0.1:10808"
  },
  {
    "name": "bastion",
    "host": "9.9.9.9",
    "port": 22,
    "username": "ops",
    "password": "pwd123456",
    "transportMode": "shell",
    "shellReadyTimeoutMs": 15000,
    "shellCommandTimeoutMs": 45000
  },
  {
    "name": "prod",
    "host": "5.6.7.8",
    "port": 22,
    "username": "bob",
    "password": "yyy",
    "socksProxy": "socks://127.0.0.1:10808"
  },
  {
    "name": "secure-server",
    "host": "secure.example.com",
    "port": 22,
    "username": "admin",
    "password": "your_password",
    "privateKey": "/path/to/private/key",
    "tryKeyboard": true
  }
]
```

**Object format:**

```json
{
  "dev": {
    "host": "1.2.3.4",
    "port": 22,
    "username": "alice",
    "password": "{abc=P100s0}",
    "socksProxy": "socks://127.0.0.1:10808"
  },
  "bastion": {
    "host": "9.9.9.9",
    "port": 22,
    "username": "ops",
    "password": "pwd123456",
    "transportMode": "shell",
    "shellReadyTimeoutMs": 15000,
    "shellCommandTimeoutMs": 45000
  },
  "prod": {
    "host": "5.6.7.8",
    "port": 22,
    "username": "bob",
    "password": "yyy",
    "socksProxy": "socks://127.0.0.1:10808"
  }
}
```

Then use the `--config-file` parameter:

```json
{
  "mcpServers": {
    "ssh-mcp-server": {
      "command": "npx",
      "args": [
        "-y",
        "@fangjunjie/ssh-mcp-server",
        "--config-file", "ssh-config.json"
      ]
    }
  }
}
```

#### 🔧 Method 2: Using `--ssh` with JSON Format

You can pass configuration as a JSON-formatted string directly:

```json
{
  "mcpServers": {
    "ssh-mcp-server": {
      "command": "npx",
      "args": [
        "-y",
        "@fangjunjie/ssh-mcp-server",
        "--ssh", "{\"name\":\"dev\",\"host\":\"1.2.3.4\",\"port\":22,\"username\":\"alice\",\"password\":\"{abc=P100s0}\",\"socksProxy\":\"socks://127.0.0.1:10808\"}",
        "--ssh", "{\"name\":\"bastion\",\"host\":\"9.9.9.9\",\"port\":22,\"username\":\"ops\",\"password\":\"pwd123456\",\"transportMode\":\"shell\",\"shellReadyTimeoutMs\":15000}",
        "--ssh", "{\"name\":\"prod\",\"host\":\"5.6.7.8\",\"port\":22,\"username\":\"bob\",\"password\":\"yyy\",\"socksProxy\":\"socks://127.0.0.1:10808\"}"
      ]
    }
  }
}
```

#### 📝 Method 3: Legacy Comma-Separated Format (Backwards Compatible)

For simple cases where the password does not contain special characters, the legacy format can still be used:

```bash
npx @fangjunjie/ssh-mcp-server \
  --ssh "name=dev,host=1.2.3.4,port=22,user=alice,password=xxx" \
  --ssh "name=prod,host=5.6.7.8,port=22,user=bob,password=yyy"
```

> **⚠️ Note**: The legacy format may have issues handling passwords that contain special characters (such as `=`, `,`, `{`, `}`). If the password contains special characters, please use Method 1 or Method 2.

When calling MCP tools, specify the target connection name via the `connectionName` parameter; if not specified, the default connection is used.

Example (execute command on the prod connection):

```json
{
  "tool": "execute-command",
  "params": {
    "cmdString": "ls -al",
    "connectionName": "prod"
  }
}
```

Example (command execution with timeout option):

```json
{
  "tool": "execute-command",
  "params": {
    "cmdString": "ping -c 10 127.0.0.1",
    "connectionName": "prod",
    "timeout": 5000
  }
}
```

### ⏱️ Command Execution Timeout

The `execute-command` tool supports a timeout option to prevent commands from hanging indefinitely:

- **timeout**: Command execution timeout in milliseconds (optional, default 30000ms)
- In `shell` mode, `shellCommandTimeoutMs` can also be set per connection in the JSON config file
- Error responses now include stable `code`, `message`, `retriable` fields for easier handling by upstream Agents

This is particularly useful for long-running processes like `ping`, `tail -f`, or other commands that may block execution.

### 🗂️ List All SSH Servers

All available SSH server configurations can be retrieved via the MCP tool `list-servers`:

Call example:

```json
{
  "tool": "list-servers",
  "params": {}
}
```

Response example:

```json
[
  { "name": "dev", "host": "1.2.3.4", "port": 22, "username": "alice" },
  { "name": "prod", "host": "5.6.7.8", "port": 22, "username": "bob" }
]
```

### ⚙️ Command-Line Options Reference

```text
Options:
  --config-file       Path to JSON configuration file (recommended for multi-server setups)
  --ssh-config-file   Path to SSH config file (default: ~/.ssh/config)
  --ssh               SSH connection configuration (can be a JSON string or legacy format)
  -h, --host          SSH server host address or alias from SSH config
  -p, --port          SSH server port
  -u, --username      SSH username
  -w, --password      SSH password
  -k, --privateKey    Path to SSH private key file
  -P, --passphrase    Private key passphrase (if any)
  -a, --agent         SSH agent socket path
  --try-keyboard      Enable keyboard-interactive authentication for 2FA/MFA support (default: false)
  -W, --whitelist     Command whitelist, comma-separated regular expressions
  -B, --blacklist     Command blacklist, comma-separated regular expressions
  -s, --socksProxy    SOCKS proxy address (e.g. socks://user:password@host:port)
  --allowed-local-paths   Additional local paths accessible by upload/download, comma-separated
  --allowed-remote-paths  Remote paths accessible by SFTP upload/download (POSIX absolute paths), comma-separated
  --transport-mode    SSH transport mode: exec or shell (default: exec)
  --shell-ready-timeout   Shell readiness detection timeout in milliseconds (default: 10000)
  --command-template  Command template; use <quotedCommand> for shell-quoted insertion, <command> for verbatim
  --pty               Allocate a pseudo-terminal for command execution (default: true)
  --pre-connect       Pre-connect to all configured SSH servers at startup
```

## 🛡️ Security Considerations

This server provides powerful capabilities for executing commands and transferring files on remote servers. To ensure safe usage, please note the following:

- **Command Whitelist**: It is *strongly recommended* to use the `--whitelist` option to restrict the set of executable commands. Without a whitelist, any command can be executed on the remote server, which may pose significant security risks.
- **Private Key Security**: The server reads SSH private keys into memory. Make sure the machine running `ssh-mcp-server` is secure. Do not expose the server to untrusted networks.
- **Denial of Service (DoS)**: The server has no built-in rate limiting. An attacker could launch a DoS attack by sending a large number of connection requests or large file transfers to the server. It is recommended to run the server behind a firewall or reverse proxy with rate-limiting capabilities.
- **Path Traversal**: The server has built-in protection against local filesystem path traversal attacks. However, care should still be taken with paths used in `upload` and `download` commands.
- **Local Transfer Scope**: By default, only the current working directory is accessible. It is recommended to relax the scope via `--allowed-local-paths` or `allowedLocalPaths` in the config file only when explicitly trusted.
- **Remote Transfer Scope**: SFTP upload/download only accepts absolute POSIX paths. When `allowedRemotePaths` (or `--allowed-remote-paths`) is not configured, any remote path is allowed but a warning is printed at startup. It is strongly recommended to explicitly configure an `allowedRemotePaths` whitelist to prevent the model from reading or writing sensitive files such as `~/.ssh/authorized_keys` or `/etc/sshd_config` after a prompt injection attack.

## 🎮 Demo

### 🖥️ Cursor Integration

![demo_1.png](images/demo_1.png)

![demo_2.png](images/demo_2.png)

## 🌟 Star History

[![Star History Chart](https://api.star-history.com/svg?repos=classfang/ssh-mcp-server&type=date&legend=top-left)](https://www.star-history.com/#classfang/ssh-mcp-server&type=date&legend=top-left)
