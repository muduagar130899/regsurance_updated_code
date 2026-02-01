#!/bin/bash

# Universal script to kill processes on any port(s)
# Automatically detects OS and runs appropriate command
# Ports can be set via PORT environment variable or defaults to config
# Supports single port or comma-separated multiple ports

# Source the configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/config.sh"

# Get and validate the port numbers
PORTS=$(validate_ports)

# Check if validation failed (empty result means script should exit)
if [ -z "$PORTS" ]; then
    echo "❌ No ports set in configuration"
    echo "💡 Please set PORT_NUMBER in _scripts/config.sh or use PORT environment variable"
    echo "🔄 Skipping port kill process..."
    exit 0
fi

echo "🚀 Universal Port Killer"
echo "========================"
echo "🎯 Target ports: $PORTS"
echo ""

# Function to kill processes on macOS/Linux
kill_unix() {
    local ports_array=($(get_ports_array))
    local total_killed=0
    
    for port in "${ports_array[@]}"; do
        echo "🔍 Checking for processes on port $port..."
        
        # Find processes using the port
        PIDS=$(lsof -ti:$port 2>/dev/null)
        
        if [ -z "$PIDS" ]; then
            echo "✅ No processes found running on port $port"
            continue
        fi
        
        echo "🎯 Found processes on port $port: $PIDS"
        echo "💀 Killing processes on port $port..."
        
        # Kill each process
        for PID in $PIDS; do
            echo "   Killing PID: $PID (port $port)"
            kill -9 $PID 2>/dev/null
            total_killed=$((total_killed + 1))
        done
        
        echo "✅ Successfully killed all processes on port $port"
        echo ""
    done
    
    echo "🎉 Total processes killed: $total_killed"
}

# Function to kill processes on Windows (if running in WSL/Git Bash)
kill_windows() {
    local ports_array=($(get_ports_array))
    local total_killed=0
    
    for port in "${ports_array[@]}"; do
        echo "🔍 Checking for processes on port $port..."
        
        # Try to use netstat and taskkill
        PIDS=$(netstat -ano | grep :$port | awk '{print $5}' | sort -u 2>/dev/null)
        
        if [ -z "$PIDS" ]; then
            echo "✅ No processes found running on port $port"
            continue
        fi
        
        echo "🎯 Found processes on port $port: $PIDS"
        echo "💀 Killing processes on port $port..."
        
        # Kill each process
        for PID in $PIDS; do
            if [ "$PID" != "0" ] && [ -n "$PID" ]; then
                echo "   Killing PID: $PID (port $port)"
                taskkill //F //PID $PID 2>/dev/null
                total_killed=$((total_killed + 1))
            fi
        done
        
        echo "✅ Successfully killed all processes on port $port"
        echo ""
    done
    
    echo "🎉 Total processes killed: $total_killed"
}

# Detect OS and run appropriate function
if [[ "$OSTYPE" == "darwin"* ]]; then
    echo "📱 Detected: macOS"
    kill_unix
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    echo "🐧 Detected: Linux"
    kill_unix
elif [[ "$OSTYPE" == "msys" ]] || [[ "$OSTYPE" == "cygwin" ]]; then
    echo "🪟 Detected: Windows (Git Bash/Cygwin)"
    kill_windows
else
    echo "❌ Unsupported operating system: $OSTYPE"
    echo "💡 Supported systems: macOS, Linux, Windows (Git Bash/Cygwin)"
    exit 1
fi

echo ""
echo "🔍 Verifying ports are free..."
sleep 2

# Verify ports are free
ports_array=($(get_ports_array))
for port in "${ports_array[@]}"; do
    if [[ "$OSTYPE" == "darwin"* ]] || [[ "$OSTYPE" == "linux-gnu"* ]]; then
        if lsof -i:$port >/dev/null 2>&1; then
            echo "⚠️  Warning: Port $port is still in use"
            echo "🔍 Current processes on port $port:"
            lsof -i:$port
        else
            echo "✅ Port $port is now free!"
        fi
    elif [[ "$OSTYPE" == "msys" ]] || [[ "$OSTYPE" == "cygwin" ]]; then
        if netstat -ano | grep :$port >/dev/null 2>&1; then
            echo "⚠️  Warning: Port $port is still in use"
            echo "🔍 Current processes on port $port:"
            netstat -ano | grep :$port
        else
            echo "✅ Port $port is now free!"
        fi
    fi
done

echo ""
echo "🎉 Script completed!"
