#requires -Version 5.1
<#
Starts the repository-installed n8n service as an independent background process.
- Uses supported N8N_LISTEN_ADDRESS=127.0.0.1 (not the unsupported --host flag)
- Preserves the existing C:\Users\foryo\.n8n data directory and encryption key
- Single instance via PID file + port/health check
- Redirected logs and PID tracking under logs\n8n
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$logDir = Join-Path $root 'logs\n8n'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$pidFile = Join-Path $logDir 'n8n.pid'
$stdout = Join-Path $logDir 'stdout.log'
$stderr = Join-Path $logDir 'stderr.log'

function Test-Health {
    try {
        $r = Invoke-WebRequest -Uri 'http://127.0.0.1:5678/healthz' -UseBasicParsing -TimeoutSec 2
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
$env:N8N_LISTEN_ADDRESS = '127.0.0.1'
$env:N8N_PORT = '5678'
Remove-Item Env:N8N_HOST -ErrorAction SilentlyContinue
$proc = Start-Process -FilePath $node -ArgumentList 'node_modules\n8n\bin\n8n', 'start' -WorkingDirectory $root `
    -RedirectStandardOutput $stdout -RedirectStandardError $stderr -WindowStyle Hidden -PassThru
Set-Content -Path $pidFile -Value $proc.Id -Encoding ASCII

$deadline = (Get-Date).AddSeconds(120)
while ((Get-Date) -lt $deadline) {
    if ($proc.HasExited) {
        Write-Error "n8n exited early with code $($proc.ExitCode). See $stderr"
        exit 1
    }
    if (Test-Health) {
        Write-Output "STARTED pid=$($proc.Id) health=ok"
        exit 0
    }
    Start-Sleep -Milliseconds 700
}
Write-Error "n8n failed to become healthy within 120s (pid=$($proc.Id)). See $stderr"
exit 1
