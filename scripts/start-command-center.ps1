#requires -Version 5.1
<#
Starts the AI Company Command Center as an independent background process.
- Loopback only (127.0.0.1:55005, enforced in tools/server.js)
- Single instance via PID file + health check
- Redirected logs and PID tracking under logs\command-center
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$logDir = Join-Path $root 'logs\command-center'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$pidFile = Join-Path $logDir 'command-center.pid'
$stdout = Join-Path $logDir 'stdout.log'
$stderr = Join-Path $logDir 'stderr.log'

function Test-Health {
    try {
        $r = Invoke-WebRequest -Uri 'http://127.0.0.1:55005/api/health' -UseBasicParsing -TimeoutSec 2
        return ($r.StatusCode -eq 200)
    } catch { return $false }
}

if (Test-Path $pidFile) {
    $existing = (Get-Content $pidFile -ErrorAction SilentlyContinue | Select-Object -First 1)
    if ($existing -match '^\d+$') {
        $p = Get-Process -Id ([int]$existing) -ErrorAction SilentlyContinue
        if ($p -and (Test-Health)) {
            Write-Output "ALREADY_RUNNING pid=$existing health=ok"
            exit 0
        }
    }
}
if (Test-Health) {
    Write-Output 'HEALTH_OK_BUT_PID_FILE_MISSING - refusing duplicate start'
    exit 1
}

$node = (Get-Command node.exe -ErrorAction SilentlyContinue).Source
if (-not $node) { $node = 'C:\Program Files\nodejs\node.exe' }
$proc = Start-Process -FilePath $node -ArgumentList 'tools\server.js' -WorkingDirectory $root `
    -RedirectStandardOutput $stdout -RedirectStandardError $stderr -WindowStyle Hidden -PassThru
Set-Content -Path $pidFile -Value $proc.Id -Encoding ASCII

$deadline = (Get-Date).AddSeconds(20)
while ((Get-Date) -lt $deadline) {
    if (Test-Health) {
        Write-Output "STARTED pid=$($proc.Id) health=ok"
        exit 0
    }
    Start-Sleep -Milliseconds 300
}
Write-Error "Command Center failed to become healthy (pid=$($proc.Id)). See $stderr"
exit 1
