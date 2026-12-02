param(
  [Parameter(Mandatory=$true)][string]$RepoUrl
)

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (-not (Test-Path .git)) { git init }
git add -A
git diff --cached --quiet
if ($LASTEXITCODE -ne 0) { git commit -m "Deploy Arkanoid Evolution" }

git branch -M main
$hasOrigin = git remote | Select-String -Quiet '^origin$'
if ($hasOrigin) { git remote set-url origin $RepoUrl } else { git remote add origin $RepoUrl }

git push -u origin main
if ($LASTEXITCODE -ne 0) { throw "Git push misslyckades. Kontrollera repo-URL och autentisering." }
Write-Host "Pushed. Now create a Render Static Site with: Root Directory empty, Build Command empty, Publish Directory ."