# Universal script to kill processes on any port(s)
# Ports must be set via PORT environment variable or in config file
# Supports single port or comma-separated multiple ports

# Check if port is set
if (-not $env:PORT) {
    Write-Host "❌ No ports set in configuration" -ForegroundColor Red
    Write-Host "💡 Please set PORT environment variable or configure PORT_NUMBER in _scripts/config.sh" -ForegroundColor Yellow
    Write-Host "🔄 Skipping port kill process..." -ForegroundColor Yellow
    exit 0
}

$PORTS = $env:PORT

Write-Host "🚀 Universal Port Killer" -ForegroundColor Green
Write-Host "========================" -ForegroundColor Green
Write-Host "🎯 Target ports: $PORTS" -ForegroundColor Cyan
Write-Host "🔍 Detected: Windows PowerShell" -ForegroundColor Green
Write-Host ""

# Split comma-separated ports
$portArray = $PORTS -split ','
$totalKilled = 0

foreach ($port in $portArray) {
    $port = $port.Trim()
    Write-Host "🔍 Checking for processes on port $port..." -ForegroundColor Yellow
    
    try {
        # Find processes using the port
        $processes = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue
        
        if ($processes) {
            Write-Host "🎯 Found processes on port $port:" -ForegroundColor Cyan
            $portKilled = 0
            foreach ($process in $processes) {
                $pid = $process.OwningProcess
                $processName = (Get-Process -Id $pid -ErrorAction SilentlyContinue).ProcessName
                Write-Host "   PID: $pid - Process: $processName" -ForegroundColor White
                
                Write-Host "💀 Killing process $pid..." -ForegroundColor Red
                Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
                $portKilled++
                $totalKilled++
            }
            Write-Host "✅ Successfully killed $portKilled processes on port $port" -ForegroundColor Green
        } else {
            Write-Host "✅ No processes found running on port $port" -ForegroundColor Green
        }
    } catch {
        Write-Host "❌ Error occurred on port $port`: $($_.Exception.Message)" -ForegroundColor Red
    }
    Write-Host ""
}

Write-Host "🔍 Verifying ports are free..." -ForegroundColor Yellow
Start-Sleep -Seconds 2

# Verify all ports are free
foreach ($port in $portArray) {
    $port = $port.Trim()
    $remainingProcesses = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue
    if ($remainingProcesses) {
        Write-Host "⚠️  Warning: Port $port is still in use" -ForegroundColor Yellow
        Write-Host "🔍 Current processes on port $port:" -ForegroundColor Cyan
        $remainingProcesses | ForEach-Object {
            $pid = $_.OwningProcess
            $processName = (Get-Process -Id $pid -ErrorAction SilentlyContinue).ProcessName
            Write-Host "   PID: $pid - Process: $processName" -ForegroundColor White
        }
    } else {
        Write-Host "✅ Port $port is now free!" -ForegroundColor Green
    }
}

Write-Host ""
Write-Host "🎉 Total processes killed: $totalKilled" -ForegroundColor Green
Write-Host "🎉 Script completed!" -ForegroundColor Green
