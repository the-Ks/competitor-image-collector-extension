$ErrorActionPreference = "Stop"

$repositoryRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$systemRoot = Join-Path $repositoryRoot "system"

Push-Location $repositoryRoot
try {
    node --test `
        tests\m6-b2-manual-link-task-execution.test.js `
        tests\m6-b3-failure-recovery-stability.test.js
    if ($LASTEXITCODE -ne 0) { throw "M6-B.3 plugin recovery tests failed." }
}
finally {
    Pop-Location
}

Push-Location $systemRoot
try {
    & .\.venv\Scripts\python.exe -m pytest `
        tests\test_collection_tasks.py `
        -q
    if ($LASTEXITCODE -ne 0) { throw "M6-B.3 task queue recovery tests failed." }
}
finally {
    Pop-Location
}

Write-Output "M6_B3_AUTOMATED_FAILURE_RECOVERY_GATE = PASS"
Write-Output "M6_B3_REAL_CHROME_FAILURE_RETEST = RC2_TARGETED_PASS_RECORDED"
Write-Output "M6_B3_REAL_CHROME_LEASE_RECOVERY_RETEST = RC1_PASS_RECORDED"
