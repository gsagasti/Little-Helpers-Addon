# Copies both packs into Minecraft Bedrock's development pack folders.
# Run it after every change, then in-game: leave the world and re-enter (or /reload for script-only changes).
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$dev  = Join-Path $env:APPDATA "Minecraft Bedrock\Users\Shared"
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
