$ErrorActionPreference = "Stop"

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$systemRoot = Join-Path $repoRoot "system"
$frontendRoot = Join-Path $systemRoot "frontend"
$pythonExe = Join-Path $systemRoot ".venv\Scripts\python.exe"
$testDataRoot = Join-Path (Join-Path $systemRoot ".cache") ("test-all-" + [Guid]::NewGuid().ToString("N"))
$testDatabase = Join-Path $testDataRoot "012-system-test.db"

New-Item -ItemType Directory -Force $testDataRoot | Out-Null
$env:DATABASE_URL = "sqlite:///" + $testDatabase.Replace("\", "/")
$env:PRODUCT_IMAGE_STORAGE_DIR = Join-Path $testDataRoot "product-images"

function Invoke-Step {
    param(
        [string]$Name,
        [scriptblock]$Command
    )

    Write-Output ""
    Write-Output "== $Name =="
    $global:LASTEXITCODE = 0
    & $Command
    if ($LASTEXITCODE -ne 0) {
        throw "$Name failed with exit code $LASTEXITCODE."
    }
}

function Assert-Path {
    param([string]$Path, [string]$Message)
    if (-not (Test-Path $Path)) {
        Write-Error $Message
        exit 1
    }
}

Assert-Path $pythonExe "Missing system Python environment. From system\\ run: py -3.12 -m venv .venv; .\\.venv\\Scripts\\python.exe -m pip install -e `".[dev]`""
Assert-Path (Join-Path $frontendRoot "node_modules") "Missing frontend dependencies. From system\\frontend run: npm install"

Set-Location $repoRoot
Write-Output "Using isolated validation data: $testDataRoot"

Invoke-Step "Plugin Node tests" {
    node --test tests\*.js
}

Invoke-Step "Plugin JavaScript syntax" {
    Get-ChildItem extension -Filter *.js | ForEach-Object { node --check $_.FullName }
    Get-ChildItem tests -Filter *.js | ForEach-Object { node --check $_.FullName }
}

Invoke-Step "Manifest JSON and permission boundary" {
    node -e "const fs=require('fs');const m=JSON.parse(fs.readFileSync('extension/manifest.json','utf8'));const text=JSON.stringify(m);const forbidden=['<all_urls>','http://*/*','https://*/*','http://localhost/*','http://0.0.0.0/*'];for(const p of forbidden){if(text.includes(p)){throw new Error('forbidden manifest permission: '+p)}};console.log('manifest-ok')"
}

Invoke-Step "Project brain graph" {
    node scripts\validate-project-brain-graph.js
}

Invoke-Step "Backend pytest" {
    Set-Location $systemRoot
    & $pythonExe -m pytest -q
}

Invoke-Step "Backend compileall" {
    Set-Location $systemRoot
    & $pythonExe -m compileall src tests scripts
}

Invoke-Step "R3 migration script syntax" {
    Set-Location $repoRoot
    $errors = $null
    $tokens = $null
    [System.Management.Automation.Language.Parser]::ParseFile(
        (Resolve-Path "scripts\\migrate-local-data.ps1"),
        [ref]$tokens,
        [ref]$errors
    ) | Out-Null
    if ($errors.Count -gt 0) {
        throw "Migration PowerShell script has syntax errors."
    }
}

Invoke-Step "Backend Alembic upgrade" {
    Set-Location $systemRoot
    & $pythonExe -m alembic upgrade head
}

Invoke-Step "Frontend lint" {
    Set-Location $frontendRoot
    npm run lint
}

Invoke-Step "Frontend Vitest" {
    Set-Location $frontendRoot
    npm run test:run
}

Invoke-Step "Frontend build" {
    Set-Location $frontendRoot
    npm run build
}

Invoke-Step "Git diff check" {
    Set-Location $repoRoot
    git diff --check
}

Write-Output ""
Write-Output "All configured checks completed."
