@echo off
REM Universal script to kill processes on any port(s)
REM Ports must be set via PORT environment variable or in config file
REM Supports single port or comma-separated multiple ports

REM Check if port is set
if "%PORT%"=="" (
    echo ❌ No ports set in configuration
    echo 💡 Please set PORT environment variable or configure PORT_NUMBER in _scripts/config.sh
    echo 🔄 Skipping port kill process...
    exit /b 0
)

echo 🚀 Universal Port Killer
echo ========================
echo 🎯 Target ports: %PORT%
echo 🔍 Detected: Windows
echo.

REM Split comma-separated ports and process each one
set TOTAL_KILLED=0
for %%p in (%PORT: =%) do (
    call :kill_port %%p
)

echo.
echo 🔍 Verifying ports are free...
timeout /t 2 /nobreak >nul

REM Verify all ports are free
for %%p in (%PORT: =%) do (
    call :verify_port %%p
)

echo.
echo 🎉 Total processes killed: %TOTAL_KILLED%
echo 🎉 Script completed!
pause
goto :eof

:kill_port
set CURRENT_PORT=%~1
echo 🔍 Checking for processes on port %CURRENT_PORT%...

REM Find processes using the port
set PORT_KILLED=0
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :%CURRENT_PORT%') do (
    if not "%%a"=="0" (
        echo 🎯 Found process on port %CURRENT_PORT%: %%a
        echo 💀 Killing process %%a...
        taskkill //F //PID %%a >nul 2>&1
        set /a PORT_KILLED+=1
        set /a TOTAL_KILLED+=1
    )
)

if %PORT_KILLED% equ 0 (
    echo ✅ No processes found running on port %CURRENT_PORT%
) else (
    echo ✅ Successfully killed %PORT_KILLED% processes on port %CURRENT_PORT%
)
echo.
goto :eof

:verify_port
set CURRENT_PORT=%~1
netstat -ano | findstr :%CURRENT_PORT% >nul 2>&1
if %errorlevel% equ 0 (
    echo ⚠️  Warning: Port %CURRENT_PORT% is still in use
    echo 🔍 Current processes on port %CURRENT_PORT%:
    netstat -ano | findstr :%CURRENT_PORT%
) else (
    echo ✅ Port %CURRENT_PORT% is now free!
)
goto :eof
