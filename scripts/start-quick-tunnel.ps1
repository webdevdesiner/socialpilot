$ErrorActionPreference = "Stop"
$cf = "C:\Program Files (x86)\cloudflared\cloudflared.exe"
$logDir = Join-Path $PSScriptRoot "..\logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$errLog = Join-Path $logDir "cloudflared-err.log"
Remove-Item $errLog -ErrorAction SilentlyContinue

$p = Start-Process -FilePath $cf -ArgumentList @(
  "tunnel", "--url", "http://127.0.0.1:3001", "--loglevel", "info"
) -RedirectStandardError $errLog -WindowStyle Hidden -PassThru

$hostName = $null
for ($i = 0; $i -lt 40; $i++) {
  Start-Sleep -Seconds 2
  if (Test-Path $errLog) {
    $m = Select-String -Path $errLog -Pattern "https://[a-z0-9-]+\.trycloudflare\.com" | Select-Object -First 1
    if ($m) {
      $hostName = ($m.Matches.Value -replace "https://", "")
      break
    }
  }
}

if (-not $hostName) {
  Write-Error "Tunnel URL not found in logs"
  exit 1
}

$resolved = $false
for ($i = 0; $i -lt 24; $i++) {
  $lookup = nslookup $hostName 8.8.8.8 2>&1 | Out-String
  if ($lookup -notmatch "Non-existent domain" -and $lookup -notmatch "n.o encontrou") {
    $resolved = $true
    break
  }
  Start-Sleep -Seconds 5
}

@{
  pid = $p.Id
  hostname = $hostName
  publicBase = "https://$hostName"
  dnsResolvedPublic = $resolved
} | ConvertTo-Json