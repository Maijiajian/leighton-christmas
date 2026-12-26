# 把 dist/ 发布到 GitHub Pages 仓库 Maijiajian/maijiajian.github.io。
# 用法：先 npm run build，再 powershell -File scripts/publish-pages.ps1
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$dist = Join-Path $root 'dist'
if (-not (Test-Path $dist)) { throw 'dist/ 不存在，请先执行 npm run build' }

$stage = Join-Path $env:TEMP 'gh-pages-site'
if (Test-Path $stage) { Remove-Item -Recurse -Force $stage }
New-Item -ItemType Directory -Path $stage | Out-Null

Copy-Item -Path (Join-Path $dist '*') -Destination $stage -Recurse -Force
# GitHub Pages 没有 /admin 的重写规则，用 404.html 兜底交给前端路由
Copy-Item -Path (Join-Path $stage 'index.html') -Destination (Join-Path $stage '404.html') -Force
# 关掉 Jekyll，避免以下划线开头的文件被忽略
New-Item -ItemType File -Path (Join-Path $stage '.nojekyll') -Force | Out-Null

Set-Location $stage
# git 会把进度写到 stderr，这里临时放宽错误策略，只按退出码判断成败
$ErrorActionPreference = 'Continue'
git init -q -b main
git add -A
git -c user.name='Maijiajian' -c user.email='maijiajian061218@qq.com' commit -q --allow-empty -m 'publish: Leighton''s Christmas Tree site'
git remote add origin https://github.com/Maijiajian/maijiajian.github.io.git

$pushed = $false
for ($i = 1; $i -le 12; $i++) {
  git push -f origin main 2>&1 | Out-Null
  if ($LASTEXITCODE -eq 0) { $pushed = $true; Write-Host "已推送（第 $i 次尝试）"; break }
  Write-Host "第 $i 次推送失败，10 秒后重试…"
  Start-Sleep -Seconds 10
}

Set-Location $root
Remove-Item -Recurse -Force $stage
if (-not $pushed) { throw '推送到 GitHub 失败，请检查网络后重试' }
Write-Host '已发布：https://maijiajian.github.io/（通常 1~3 分钟后生效）'
