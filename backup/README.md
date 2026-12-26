# 公开用户内容备份

这里保存网站上**对所有人公开可见**的用户内容快照，随仓库一起保存在 GitHub，作为长期备份。

## 目录内容

| 路径 | 说明 |
| --- | --- |
| `content.json` | 最新一次快照：公开挂饰与祝福、树底礼物盒、公开网站设置、统计数字 |
| `media/photos/` | 访客上传的拍立得照片原图 |
| `media/drawings/` | 访客在线手绘的作品原图 |
| `media/gifts/` | 礼物盒图片（如果有） |

`content.json` 里每个挂饰 / 礼物的 `photo_file`、`drawing_file`、`image_file` 指向对应的本地图片文件。

## 不包含什么

- **私人信件、私信图片**：这些内容只允许网站主人在后台查看，不会进入这里。
- **私密挂饰的昵称、祝福、照片**：在快照中只会以脱敏的占位信息（`type: "secret"`）出现。
- 访问明细（`visits`）、管理员账号、访问密码哈希等仅主人可见的数据。

## 如何更新

更新内容不需要手动复制粘贴，在项目根目录执行：

```powershell
npm run backup:content
git add backup
git commit -m "backup: 同步公开用户内容"
git push
```

脚本会读取 `.env.local` 里的 `VITE_SUPABASE_URL` 与 `VITE_SUPABASE_ANON_KEY`（也可以直接用同名环境变量），
通过公开接口拉取最新数据与图片：

- 图片按原存储路径存放，内容没变时会自动跳过，只新增或更新有变化的图片；
- `content.json` 每次都会刷新 `generated_at` 时间戳；
- 后台隐藏或删除的内容不会从本目录删除，已备份的文件会一直保留。

> 注意：本目录会进入公开的 GitHub 仓库，请只备份愿意公开的内容；私人信件请留在 Supabase 私有表中。
