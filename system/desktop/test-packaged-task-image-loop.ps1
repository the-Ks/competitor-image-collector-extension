$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

$systemRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$sidecar = (Resolve-Path (Join-Path $PSScriptRoot "artifacts\m6-release-r3-3-internal\sidecars\guanlan-backend.exe")).Path
$fixture = (Resolve-Path (Join-Path $systemRoot "tests\fixtures\taobao_visible_product_v1.json")).Path
$cacheRoot = [IO.Path]::GetFullPath((Join-Path $systemRoot ".cache")).TrimEnd("\")
$runRoot = [IO.Path]::GetFullPath((Join-Path $cacheRoot ("r4-packaged-image-loop-" + [guid]::NewGuid().ToString("N"))))
$dataRoot = Join-Path $runRoot "r2-internal-test"
$evidencePath = Join-Path $cacheRoot "latest-packaged-image-loop.json"
$formalRoot = Join-Path $env:LOCALAPPDATA "Shanghaiguanlan"
$realDatabase = (Resolve-Path (Join-Path $systemRoot "data\012-system.db")).Path
$realDatabaseHashBefore = (Get-FileHash -LiteralPath $realDatabase -Algorithm SHA256).Hash
$cachePrefix = $cacheRoot + "\"
$process = $null
$http = $null

if (-not $runRoot.StartsWith($cachePrefix, [StringComparison]::OrdinalIgnoreCase)) {
    throw "Packaged image smoke escaped the isolated cache root: $runRoot"
}
if (Test-Path -LiteralPath $formalRoot) {
    throw "Packaged image smoke refuses to run while the formal data root exists: $formalRoot"
}
if (Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort 18012 -State Listen -ErrorAction SilentlyContinue) {
    throw "Packaged image smoke requires port 127.0.0.1:18012 to be free."
}

function Wait-PackagedHealth([Diagnostics.Process]$Process, [string]$LaunchToken) {
    $deadline = (Get-Date).AddSeconds(60)
    do {
        if ($Process.HasExited) {
            throw "Packaged sidecar exited before health became ready: $($Process.StandardError.ReadToEnd())"
        }
        try {
            $health = Invoke-RestMethod -Uri "http://127.0.0.1:18012/health/desktop" -TimeoutSec 1
            if ($health.status -eq "ready" -and $health.launch_token -eq $LaunchToken) { return }
        }
        catch { }
        Start-Sleep -Milliseconds 250
    } while ((Get-Date) -lt $deadline)
    throw "Packaged sidecar health timed out."
}

function Send-ProductImage(
    [Net.Http.HttpClient]$Client,
    [string]$ProductId,
    [byte[]]$Bytes,
    [string]$MimeType,
    [string]$Category,
    [int]$SortOrder,
    [string]$Filename
) {
    $multipart = [Net.Http.MultipartFormDataContent]::new()
    try {
        $multipart.Add([Net.Http.StringContent]::new($Category), "category")
        $multipart.Add([Net.Http.StringContent]::new([string]$SortOrder), "sort_order")
        $fileContent = [Net.Http.ByteArrayContent]::new($Bytes)
        $fileContent.Headers.ContentType = [Net.Http.Headers.MediaTypeHeaderValue]::new($MimeType)
        $multipart.Add($fileContent, "file", $Filename)
        $response = $Client.PostAsync(
            "http://127.0.0.1:18012/api/v1/local-connector/taobao/products/$ProductId/images",
            $multipart
        ).GetAwaiter().GetResult()
        $body = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
        if (-not $response.IsSuccessStatusCode) {
            throw "Image upload failed with HTTP $([int]$response.StatusCode): $body"
        }
        return $body | ConvertFrom-Json
    }
    finally {
        $multipart.Dispose()
    }
}

try {
    New-Item -ItemType Directory -Force $dataRoot | Out-Null
    $launchToken = [guid]::NewGuid().ToString()
    $startInfo = [Diagnostics.ProcessStartInfo]::new($sidecar)
    $startInfo.WorkingDirectory = $dataRoot
    $startInfo.UseShellExecute = $false
    $startInfo.CreateNoWindow = $true
    $startInfo.RedirectStandardInput = $true
    $startInfo.RedirectStandardOutput = $true
    $startInfo.RedirectStandardError = $true
    $startInfo.Environment["GUANLAN_DATA_DIR"] = $dataRoot
    $startInfo.Environment["GUANLAN_DATA_MODE"] = "internal"
    $startInfo.Environment["GUANLAN_APP_VERSION"] = "0.1.0-rc.2"
    $startInfo.Environment["GUANLAN_DESKTOP_LAUNCH_TOKEN"] = $launchToken
    $process = [Diagnostics.Process]::new()
    $process.StartInfo = $startInfo
    [void]$process.Start()
    Wait-PackagedHealth $process $launchToken

    $payload = Get-Content -LiteralPath $fixture -Raw | ConvertFrom-Json
    $ingest = Invoke-RestMethod `
        -Uri "http://127.0.0.1:18012/api/v1/local-connector/taobao/products" `
        -Method Post `
        -ContentType "application/json" `
        -Body ($payload | ConvertTo-Json -Depth 12)

    Add-Type -AssemblyName System.Net.Http
    $http = [Net.Http.HttpClient]::new()
    $pngBytes = [Convert]::FromBase64String("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=")
    $jpegBytes = [Convert]::FromBase64String(
        "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////" +
        "2wBDAf//////////////////////////////////////////////////////////////////////////////////////" +
        "wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/" +
        "9oADAMBAAIQAxAAAAH/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAEFAqf/xAAUEQEAAAAAAAAAAAAA" +
        "AAAAAAAA/9oACAEDAQE/ASP/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAECAQE/ASP/xAAUEAEAAAAAAAAA" +
        "AAAAAAAAAAAA/9oACAEBAAY/Al//xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAE/If/Z"
    )
    $main = Send-ProductImage $http $payload.product_id $pngBytes "image/png" "main" 1 "main.png"
    $detail = Send-ProductImage $http $payload.product_id $jpegBytes "image/jpeg" "detail" 2 "detail.jpg"

    $products = Invoke-RestMethod -Uri "http://127.0.0.1:18012/api/v1/products?platform=TAOBAO&page=1&page_size=100"
    $product = @($products.items | Where-Object { $_.id -eq $ingest.product_id })
    if ($product.Count -ne 1) { throw "Packaged product listing did not return the ingested product." }
    if ([int]$product[0].image_count -ne 2) { throw "Packaged product image count was not 2." }
    if ($product[0].cover_image_url -ne $main.image.content_url) { throw "Packaged product cover did not select the MAIN image." }

    $images = Invoke-RestMethod -Uri "http://127.0.0.1:18012/api/v1/products/$($ingest.product_id)/images"
    if ([int]$images.total -ne 2) { throw "Packaged image gallery did not return two images." }
    if ((@($images.items.category) -join ",") -ne "main,detail") { throw "Packaged image categories were not MAIN then DETAIL." }

    $mainContent = $http.GetByteArrayAsync("http://127.0.0.1:18012$($main.image.content_url)").GetAwaiter().GetResult()
    $detailContent = $http.GetByteArrayAsync("http://127.0.0.1:18012$($detail.image.content_url)").GetAwaiter().GetResult()
    $mainHash = [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($mainContent))
    $detailHash = [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($detailContent))
    if ($mainHash -ne [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($pngBytes))) {
        throw "Packaged MAIN image content changed after persistence."
    }
    if ($detailHash -ne [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($jpegBytes))) {
        throw "Packaged DETAIL image content changed after persistence."
    }

    $storedFiles = @(Get-ChildItem -LiteralPath (Join-Path $dataRoot "product-images") -Recurse -File)
    if ($storedFiles.Count -ne 2) { throw "Packaged image storage did not contain exactly two files." }
    if ((Get-FileHash -LiteralPath $realDatabase -Algorithm SHA256).Hash -ne $realDatabaseHashBefore) {
        throw "Packaged image smoke changed the real database."
    }
    if (Test-Path -LiteralPath $formalRoot) { throw "Packaged image smoke created the formal data root." }

    [ordered]@{
        schema = "shanghaiguanlan-packaged-image-loop.v1"
        app_version = "0.1.0-rc.2"
        product_count = [int]$products.total
        image_count = [int]$images.total
        categories = @($images.items.category)
        cover_image_url = [string]$product[0].cover_image_url
        main_sha256 = $mainHash
        detail_sha256 = $detailHash
        formal_data_root_created = $false
        real_database_sha256 = $realDatabaseHashBefore
    } | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $evidencePath -Encoding utf8

    Write-Output "PACKAGED_TASK_IMAGE_UPLOAD = PASS"
    Write-Output "PACKAGED_PRODUCT_COVER = PASS"
    Write-Output "PACKAGED_IMAGE_GALLERY_CONTENT = PASS"
    Write-Output "Evidence: $evidencePath"
}
finally {
    if ($http) { $http.Dispose() }
    if ($process -and -not $process.HasExited) {
        try {
            $process.StandardInput.Write("q")
            $process.StandardInput.Flush()
            if (-not $process.WaitForExit(15000)) { $process.Kill() }
        }
        catch { }
    }
    if (Test-Path -LiteralPath $runRoot) {
        $resolved = [IO.Path]::GetFullPath($runRoot)
        if (-not $resolved.StartsWith($cachePrefix, [StringComparison]::OrdinalIgnoreCase)) {
            throw "Refusing to remove a path outside the isolated cache root: $resolved"
        }
        Remove-Item -LiteralPath $resolved -Recurse -Force
    }
}
