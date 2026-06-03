$ErrorActionPreference = "Stop"

Write-Host "运行前端格式、lint、类型检查、单元测试和构建检查..."
npm --prefix apps/web run format
npm --prefix apps/web run lint
npm --prefix apps/web run typecheck
npm --prefix apps/web test -- --run
npm --prefix apps/web run build

Write-Host "运行后端 lint 和单元测试..."
$env:UV_CACHE_DIR = Join-Path (Get-Location) ".uv-cache"
$env:PYTHONUTF8 = "1"
$env:PYTHONIOENCODING = "utf-8"
Push-Location apps/api
try {
  uv run ruff check app
  uv run pytest
}
finally {
  Pop-Location
}
