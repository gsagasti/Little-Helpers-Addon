# Builds the TypeScript (src/ -> Little_Helpers_B/scripts/main.js) and copies both
# packs into Minecraft Bedrock's development pack folders.
# Run it after every change, then in-game: leave the world and re-enter (or /reload for script-only changes).
param([switch]$SkipBuild)
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot

if (-not $SkipBuild) {
  Push-Location $root
  try { npm run build; if ($LASTEXITCODE -ne 0) { throw "build failed" } }
  finally { Pop-Location }
}
$dev  = Join-Path $env:APPDATA "Minecraft Bedrock\Users\Shared\games\com.mojang"
if (-not (Test-Path $dev)) { throw "Minecraft dev folder not found: $dev" }

$targets = @{
  "Little_Helpers_B" = Join-Path $dev "development_behavior_packs\Little_Helpers_B"
  "Little_Helpers_R" = Join-Path $dev "development_resource_packs\Little_Helpers_R"
}
foreach ($name in $targets.Keys) {
  $src = Join-Path $root $name
  $dst = $targets[$name]
  if (Test-Path $dst) { Remove-Item $dst -Recurse -Force }
  Copy-Item $src $dst -Recurse
  Write-Host "copied $name -> $dst"
}
