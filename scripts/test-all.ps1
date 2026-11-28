$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$api = Join-Path $root "apps\api"
$web = Join-Path $root "apps\web"
$venvPython = Join-Path $api ".venv\Scripts\python.exe"

& $venvPython -m pytest (Join-Path $api "tests")
npm test --prefix $web -- --run
