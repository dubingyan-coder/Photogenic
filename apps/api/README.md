# Photogenic API

FastAPI 后端服务。

## 运行

```bash
uv sync
uv run fastapi dev app/main.py
```

Windows PowerShell 如果遇到 `uv cache` 权限或控制台编码问题，先在当前终端设置：

```powershell
$env:UV_CACHE_DIR="D:\Photogenic\.uv-cache"
$env:PYTHONUTF8="1"
$env:PYTHONIOENCODING="utf-8"
uv run fastapi dev app/main.py
```

## 测试

```bash
uv run pytest
```
