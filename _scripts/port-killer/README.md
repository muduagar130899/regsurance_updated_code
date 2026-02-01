# Port Management Scripts

This directory contains **4 essential scripts** to kill processes on any port. The port number is centralized and can be easily changed.

## 📁 File Structure (4 Files Only)

| File | Platform | Description |
|------|----------|-------------|
| `config.sh` | All | **Configuration** - Centralized port settings |
| `kill-port.sh` | macOS/Linux | **Universal** - Auto-detects OS, uses configurable port |
| `kill-port-windows.bat` | Windows | **Command Prompt** - Batch file for Windows |
| `kill-port-windows.ps1` | Windows | **PowerShell** - Enhanced PowerShell script |

## 🎯 Configuration

### Port Configuration
**No default port is set** - you must configure the port in one of these ways:

#### 1. Configuration File (Primary Method)
Edit `_scripts/config.sh` and set the port:
```bash
# In _scripts/config.sh
PORT_NUMBER="5000"  # Set your desired port here
```

#### 2. Environment Variable (Override)
```bash
# Set port via environment variable (overrides config file)
export PORT=3000
pnpm run kill-port

# Or inline
PORT=3000 pnpm run kill-port
```

### ⚠️ Important: No Port Set
If no port is configured, the script will:
- Display a helpful error message
- Skip the port kill process gracefully
- Allow other processes to continue

## 🚀 Usage

### Setup First (Required)
```bash
# 1. Set port in config file
echo 'PORT_NUMBER="5000"' >> _scripts/config.sh

# 2. Or use environment variable
export PORT=5000
```

### Usage After Setup
```bash
# Kill processes on configured port
pnpm run kill-port

# Or directly
./_scripts/kill-port.sh
```

### Custom Port Usage
```bash
# Override with environment variable
PORT=3000 pnpm run kill-port

# Or directly
PORT=3000 ./_scripts/kill-port.sh
```

### Windows Usage
```cmd
# Command Prompt
set PORT=3000
_scripts\kill-port-windows.bat

# PowerShell
$env:PORT=3000
.\_scripts\kill-port-windows.ps1
```

## 🔧 Configuration Files

### Shell Configuration (`config.sh`)
```bash
# Default port
DEFAULT_PORT=5000

# Get port from environment or use default
get_port() {
    if [ -n "$PORT" ]; then
        echo "$PORT"
    else
        echo "$DEFAULT_PORT"
    fi
}
```

## 🎯 Integration Examples

### In package.json
```json
{
  "scripts": {
    "kill-port": "./_scripts/kill-port-universal.sh",
    "kill-port-3000": "PORT=3000 ./_scripts/kill-port-universal.sh",
    "predev": "pnpm run kill-port && pnpm run build"
  }
}
```


## 🔄 Port Override Methods

### 1. Environment Variable (Highest Priority)
```bash
export PORT=3000
pnpm run kill-port
```

### 2. Inline Environment Variable
```bash
PORT=3000 pnpm run kill-port
```

### 3. Configuration File (Lowest Priority)
Edit `_scripts/config.sh`:
```bash
# In config.sh
DEFAULT_PORT=3000
```

## 🎉 Benefits

- ✅ **Centralized Configuration** - Change port in one place
- ✅ **Environment Override** - Override via PORT environment variable
- ✅ **Cross-Platform** - Works on macOS, Linux, Windows
- ✅ **Shell Configuration** - Simple shell script config
- ✅ **Easy Integration** - Simple shell script integration
- ✅ **Flexible Usage** - Default port or custom port per command

## 🚨 Troubleshooting

### Port Still in Use
```bash
# Check what's using the port
lsof -i:5000  # macOS/Linux
netstat -ano | findstr :5000  # Windows

# Force kill with custom port
PORT=5000 ./_scripts/kill-port-universal.sh
```

### Configuration Not Working
1. **Check environment variable**: `echo $PORT`
2. **Verify script permissions**: `chmod +x _scripts/kill-port-universal.sh`
3. **Test with explicit port**: `PORT=5000 ./_scripts/kill-port-universal.sh`

## 💡 Pro Tips

### Create Port Aliases
```bash
# Add to ~/.bashrc or ~/.zshrc
alias kill5000='PORT=5000 ./_scripts/kill-port-universal.sh'
alias kill3000='PORT=3000 ./_scripts/kill-port-universal.sh'
```

### Development Workflow
```bash
# Kill port 5000, then start development
PORT=5000 pnpm run kill-port && pnpm run dev
```

### Multiple Ports
```bash
# Kill multiple ports
PORT=5000 pnpm run kill-port
PORT=3000 pnpm run kill-port
PORT=8080 pnpm run kill-port
```