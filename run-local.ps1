$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$envFile = Join-Path $root "server\.env"
if (!(Test-Path $envFile)) {
  Write-Host "Missing server\.env. Copy server\.env.example to server\.env and add your MongoDB URI and JWT secret." -ForegroundColor Yellow
  exit 1
}
if (!(Get-Command node -ErrorAction SilentlyContinue)) { throw "Node.js 22 is required. Install Node.js 22 and reopen PowerShell." }
if (!(Test-Path (Join-Path $root "server\node_modules"))) { Push-Location (Join-Path $root "server"); npm install; Pop-Location }
if (!(Test-Path (Join-Path $root "client\node_modules"))) { Push-Location (Join-Path $root "client"); npm install; Pop-Location }
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\server'; npm run dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\client'; npm run dev"
Write-Host "Backend and frontend terminals opened. Visit http://localhost:5173 after Vite starts." -ForegroundColor Green
