# Builds src/ -> Little_Helpers_BP/scripts/main.js and copies both packs into Minecraft's dev folders.
#   .\deploy.ps1             build + copy once
#   .\deploy.ps1 -SkipBuild  copy only
#   .\deploy.ps1 -Watch      keep running: on every save, rebuild (if src changed) and copy again
# In-game: /reload after script changes; leave and re-enter the world after JSON / resource changes.
param([switch]$SkipBuild, [switch]$Watch)
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$dev  = Join-Path $env:APPDATA "Minecraft Bedrock\Users\Shared\games\com.mojang"
if (-not (Test-Path $dev)) { throw "Minecraft dev folder not found: $dev" }

$packs = @{
  "Little_Helpers_BP" = Join-Path $dev "development_behavior_packs\Little_Helpers_BP"
  "Little_Helpers_RP" = Join-Path $dev "development_resource_packs\Little_Helpers_RP"
}

function Invoke-Build([switch]$Fast) {
  Push-Location $root
  try {
    if ($Fast) { npx esbuild src/main.ts --bundle --format=esm --target=es2022 --external:@minecraft/server --outfile=Little_Helpers_BP/scripts/main.js --log-level=warning }
    else { npm run build }
    if ($LASTEXITCODE -ne 0) { throw "build failed" }
  } finally { Pop-Location }
}

function Copy-Packs {
  foreach ($name in $packs.Keys) {
    $dst = $packs[$name]
    if (Test-Path $dst) { Remove-Item $dst -Recurse -Force }
    Copy-Item (Join-Path $root $name) $dst -Recurse
  }
  Write-Host ("[{0}] packs copied" -f (Get-Date -Format "HH:mm:ss"))
}

if (-not $SkipBuild) { Invoke-Build }
Copy-Packs
if (-not $Watch) { return }

Write-Host "watching src, Little_Helpers_BP and Little_Helpers_RP (Ctrl+C to stop)"
$watcher = [System.IO.FileSystemWatcher]::new($root)
$watcher.IncludeSubdirectories = $true
$watcher.EnableRaisingEvents = $true
$filter = [System.IO.NotifyFilters]::LastWrite -bor [System.IO.NotifyFilters]::FileName
$watcher.NotifyFilter = $filter

while ($true) {
  $change = $watcher.WaitForChanged([System.IO.WatcherChangeTypes]::All, 1000)
  if ($change.TimedOut) { continue }
  $path = $change.Name
  if ($path -notmatch '^(src|Little_Helpers_BP|Little_Helpers_RP)[\\/]' -or $path -like 'Little_Helpers_BP\scripts\*') { continue }
  Start-Sleep -Milliseconds 300   # let the editor finish writing
  try {
    if ($path -like 'src\*') { Invoke-Build -Fast }
    Copy-Packs
  } catch { Write-Host "  $_" -ForegroundColor Red }
}
