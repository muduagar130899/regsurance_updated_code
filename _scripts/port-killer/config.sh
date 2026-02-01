#!/bin/bash

# Configuration file for port management scripts
# Set the port number(s) here - this is the ONLY place to set the ports
# Supports single port or comma-separated multiple ports

# Ports for the application (set this to your desired port(s))
# Examples: 
#   PORT_NUMBER=5000                   # Single port
#   PORT_NUMBER=5000,3000,8080         # Multiple ports
PORT_NUMBER=4173,3000,5000,5001,5173

# Function to get the port number(s)
get_ports() {
    # Check if PORT environment variable is set (highest priority)
    if [ -n "$PORT" ]; then
        echo "$PORT"
    # Check if port is set in config file
    elif [ -n "$PORT_NUMBER" ]; then
        echo "$PORT_NUMBER"
    else
        echo ""
    fi
}

# Function to validate ports and return empty if not set
validate_ports() {
    local ports=$(get_ports)
    if [ -z "$ports" ]; then
        echo ""
    else
        echo "$ports"
    fi
}

# Function to get ports as an array
get_ports_array() {
    local ports=$(get_ports)
    if [ -z "$ports" ]; then
        echo ""
    else
        # Convert comma-separated string to space-separated for array processing
        echo "$ports" | tr ',' ' '
    fi
}

# Export functions for use in other scripts
export -f get_ports
export -f validate_ports
export -f get_ports_array
