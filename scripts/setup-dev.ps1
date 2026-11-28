$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$api = Join-Path $root "apps\api"
$web = Join-Path $root "apps\web"
$e2e = Join-Path $root "tests\e2e"
$venv = Join-Path $api ".venv"
$venvPython = Join-Path $venv "Scripts\python.exe"

if (-not (Test-Path $venv)) {
  python -m venv $venv
}

& $venvPython -m pip install --upgrade pip
& $venvPython -m pip install -e $api

npm install --prefix $web
npm install --prefix $e2e

Write-Host "Development dependencies installed. Copy .env.example to .env and add local credentials before starting the API."
