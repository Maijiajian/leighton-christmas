# Leighton's Christmas Tree

> Leave a little light, share a little love.
>
> 一个可以真正上线、分享给朋友使用的个人圣诞树网站：夜空、手绘圣诞树、暖灯、飘雪、拍立得照片、在线手绘挂饰、私人信箱、树底礼物盒与管理员后台。

项目已经完成全部前后端源代码与数据库脚本，部署后即可通过独立网址访问（当前线上站点：`https://maijiajian.github.io/`，见 6.2 GitHub Pages 部署）。朋友无需注册或安装任何软件，打开链接就能挂挂饰、挂照片、写手绘、拆礼物、给植树人写信。

---

## 目录

- [一、当前版本功能](#一当前版本功能)
- [二、技术栈](#二技术栈)
- [三、项目结构](#三项目结构)
- [四、本地运行（5 分钟看到效果）](#四本地运行5-分钟看到效果)
- [五、上线部署完整教程](#五上线部署完整教程)
  - [1. 创建 GitHub 仓库并上传代码](#1-创建-github-仓库并上传代码)
  - [2. 创建 Supabase 项目](#2-创建-supabase-项目)
  - [3. 初始化数据库与图片存储（Storage）](#3-初始化数据库与图片存储storage)
  - [4. 配置环境变量](#4-配置环境变量)
  - [5. 创建管理员账号](#5-创建管理员账号)
  - [6. 部署到 Vercel](#6-部署到-vercel)
  - [6.1 备选：使用 Netlify 免费部署](#61-备选使用-netlify-免费部署)
  - [6.2 备选：使用 GitHub Pages 免费部署（当前线上采用）](#62-备选使用-github-pages-免费部署当前线上采用)
  - [7. 绑定自定义域名](#7-绑定自定义域名)
  - [8. 微信 / QQ 分享配置](#8-微信--qq-分享配置)
  - [9. 网站更新与维护](#9-网站更新与维护)
- [六、数据库与权限设计](#六数据库与权限设计)
- [七、素材替换与脚本说明](#七素材替换与脚本说明)
- [八、常见问题排查（FAQ）](#八常见问题排查faq)
- [九、上线后自测清单](#九上线后自测清单)

---

## 一、当前版本功能

### 访客端

| 功能 | 说明 |
| --- | --- |
| 手绘圣诞树主视觉 | 使用项目内置的手绘树素材 `public/hand-tree.webp`（由 `圣诞树图片.jpg` 处理而来），顶部爱心发光，树上 41 颗暖灯呼吸闪烁，底部雪地、礼物盒与红色信箱 |
| 星空、飘雪与流星 | Canvas 实时绘制星空闪烁、缓慢飘雪与偶尔划过的流星；尊重系统「减少动态效果」设置 |
| 开场动画 | 深空星空 → 手绘树渐显 → 灯串依次点亮 → 爱心光晕 → `Merry Christmas` → 站名与祝福 → 按钮「进入圣诞树」「点亮圣诞树」；约 4.3 秒自动进入，支持跳过；同一浏览器只自动播放一次，可在菜单中「重看开场动画」 |
| 添加挂饰 | 10 种精致 SVG 挂饰：金色星星、红色铃铛、姜饼人、圣诞袜、雪人、小熊、麋鹿、礼物盒、水晶球、圣诞糖果；支持昵称、祝福、公开 / 私密（私密挂饰在前台显示为「秘密挂饰」，不泄露昵称、祝福与图片） |
| 专属圣诞纪念卡 | 成功挂上任意挂饰后立即触发拆礼物动画，并生成一张 1080×1440 高清 PNG 纪念卡：按挂饰类型自动匹配主题配色、专属称号与专属祝福语，背景以网站同款手绘圣诞树（`public/hand-tree.webp`）作底纹，卡面包含挂饰图案、受赠人昵称（致 · 访客昵称）、赠礼人（Mr.leighton）与赠送日期，金箔边框 + 星光纹理；照片挂饰在卡面正中央圆形金托里直接铺满访客上传的那张照片（不是拍立得相框造型），手绘挂饰在卡面正中间放上传的手绘作品。弹窗只有「保存专属纪念卡」「返回圣诞树」两个按钮，提示「这是只属于你的圣诞回礼，长按图片保存这份回忆。」；点击「保存专属纪念卡」会直接触发浏览器下载自动保存（微信内被拦截时仍可长按图片保存）。纪念卡仅在当前页面内存中临时生成，不上传、不写入数据库或 localStorage，关闭弹窗 / 刷新即消失；每次赠送都会重新生成一张 |
| 挂照片（拍立得） | 桌面右侧、手机底栏与菜单均有独立入口；支持手机相册与直接拍照、JPG / PNG / WebP、拖拽缩放裁剪、自动压缩为 900×900 JPEG；树上直接显示为「小照片挂件」（细奶白边 + 木夹 + 悬挂绳，不再带拍立得白边与 `merry & bright` 小字，保证合上时照片也看得清），点击可放大查看完整拍立得造型 |
| 在线手绘挂饰 | 内置画板：画笔、橡皮、颜色选择、粗细调节、撤销、重做、清空、保存为透明 PNG，支持鼠标与触屏绘画，作为独立挂饰挂上树 |
| 挂饰自动排布 | 27 个精选位置 + 超过 27 号后按黄金分割低差异序列生成悬挂点（上限索引 999999）。显示时统一排布：优先落在自己的悬挂点，被占了就就近找空位；实在放不下时整体等比缩小（最小到 0.48 倍）再试，必要时才允许一点点重叠——保证每一枚挂饰都看得见、尽量互不遮挡，也不会压到树底的礼物盒与信箱。排布还会**提前预留**：只有「排完还能再挂一枚大号挂饰」的方案才会被采用，所以随时都有位置，新挂饰来了只做轻微微调。选位器展示的光点就是按同一套逻辑算出的真实空位（最多 14 个），点哪个就落在哪个 |
| 私人信箱 | 树底红色信箱，或右侧 / 手机底栏「私人信箱」入口。只提供两种类型：「仅植树人可见」与「匿名私信」；可选附一张图片（存入私有桶 `private-letters`）；发送成功有信封动画与文案「你的信件已经寄出，愿这份心意被温柔收藏。」，并给出 12 位「回信查询码」；之后可在「私人信箱 → 查看植树人回信」输入查询码（或直接点本浏览器寄出的信）读取植树人的回信 |
| 树底礼物盒 | 4 份默认礼物可自由编辑；支持文字、公开信、图片、音乐、惊喜网页链接；支持定时解锁与倒计时；点击拆开。礼物盒摆在树干两侧的雪地上（不占挂饰的位置，挂饰排布也会主动避开它们） |
| 点亮圣诞树 | 真实统计来自数据库：已点亮灯光（树上未隐藏的挂饰数，包括私密秘密挂饰）、公开挂饰数、礼物盒数、公开照片数；灯串会随着挂饰增加而亮起更多心愿灯 |
| 背景音乐 | 默认使用 Web Audio 实时合成的八音盒旋律，无需外部音频文件；管理员可在后台填写 `music_url` 使用自己的音乐外链；提供播放 / 暂停、音量调节、音乐开关；一进入网站就自动尝试播放（浏览器拦截自动播放时，会在第一次点击 / 按键 / 触摸时开始播放；手动暂停后会记住静音，不会再次自动播放） |
| 访问密码（可选） | 管理员后台可开启；密码只以 BCrypt 哈希保存在 `site_secrets`，访客端通过数据库 RPC `verify_site_password` 在服务端校验，不暴露在前端代码里；密码页标题为「恭喜你发现了这一棵圣诞树」。卡片右上角站着吉祥物小奶龙（`public/nailong.webp`，透明背景），平时轻轻晃动摇摆，开始输入密码时会探头偷看 |
| 移动端优化 | 390px 宽度下无横向滚动；底部 5 个触控按钮「挂饰 / 照片 / 手绘 / 礼物 / 信箱」；树自适应屏幕；弹窗适配手机 |
| 动态细节 | 环境光点缓缓上浮、`Merry Christmas` 呼吸微光、统计数字变化时弹跳、按钮悬停/按下有回弹与光泽扫过、点击按钮喷出一小簇星光（`src/lib/fx.ts`）；全部尊重系统「减少动态效果」设置 |

> **关于公开留言墙**：按当前需求，**公开留言墙已全面关闭并从界面与数据读写中移除**。现在树上只展示公开挂饰与秘密挂饰；访客想对植树人说的话，全部通过「私人信箱」以「仅植树人可见」或「匿名私信」的方式发送。`supabase/schema.sql` 已移除匿名读取留言与点赞的策略、删除 `message_wall` 视图与点赞 RPC；`send_letter` 会拒绝公开类型；旧版 `messages`、`likes` 表仅保留用于兼容历史数据（后台界面已不再提供入口，如有旧数据可在 Supabase Table Editor 中查看），普通访客无法通过网页或接口读取。

### 管理员后台（`/admin`）

- 独立登录页：Supabase 模式下使用 Supabase Auth 邮箱 + 密码；本地预览模式使用演示账号 `admin@local.test / christmas2026`。普通访客无法访问后台数据（RLS 强制）。
- **概览**：已点亮灯光、公开挂饰、礼物盒、公开照片 / 手绘、累计访问与独立访客、未读私信 6 张统计卡片；最近 7 天访问柱状图；内容审核概况；最近 8 次访问记录。
- **私人信件**：全部 / 未读 / 待回信 / 已回信 / 匿名私信筛选；查看联系方式、正文与附图（私有图片通过带时效的签名链接读取）；**植树人回信**（写回信、修改回信、删除回信，回信后自动标记已读）；标记已读 / 未读；删除。
- **挂饰与照片**：查看全部挂饰（含私密）并支持隐藏、删除、移动到新的空位（同样使用无限位置选位器）；管理照片与手绘作品，可隐藏或删除。
- **礼物盒**：新增 / 编辑 / 删除礼物；支持类型「一段文字 / 一封公开信 / 一张图片 / 一首音乐 / 惊喜网页链接」、排序值、启用开关、定时解锁时间、上传礼物图片。
- **网站设置**：修改网站英文名、中文名、英文主题、标语、首页祝福文字（支持换行）、背景音乐链接、开场动画开关；设置 / 更新 / 关闭访问密码。

---

## 二、技术栈

- **前端**：React 18 + TypeScript 5.6 + Vite 6（纯手写 CSS，无 UI 框架依赖）
- **后端 / 数据库**：Supabase（PostgreSQL + Row Level Security + Auth + Realtime + Storage）
- **数据访问**：`@supabase/supabase-js`；双数据层设计——未配置 Supabase 时自动切换到基于 `localStorage` 的本地预览模式，接口完全一致
- **部署**：GitHub + Vercel（静态站点 + `vercel.json` 重写 `/admin` 路由）
- **图像 / 动画**：SVG + Canvas + CSS 动画；无外部图片 CDN 依赖

---

## 三、项目结构

```text
圣诞树网站/
├─ index.html                       # 页面标题、SEO、OG / Twitter 分享标签、图标
├─ vercel.json                      # Vercel 路由重写（/admin、/admin/* → index.html）
├─ vite.config.ts                   # Vite 配置
├─ package.json
├─ .env.example                     # 环境变量示例（复制为 .env.local）
├─ supabase/
│  └─ schema.sql                    # 完整建库脚本：表、索引、RLS、视图、RPC、Storage、Realtime、种子数据
├─ public/
│  ├─ hand-tree.webp                 # 处理后的手绘圣诞树（透明背景 WebP，960×1200，约 80KB）
│  ├─ nailong.webp                   # 访问密码门吉祥物贴图（透明背景 WebP，359×560，约 23KB）
│  ├─ fonts/great-vibes-latin.woff2   # 「Merry Christmas」手写体标题字体（OFL 授权，latin 子集，约 42KB，自托管不依赖系统字体）
│  ├─ og-cover.png                  # 社交分享封面（1200×630）
│  ├─ apple-touch-icon.png          # iOS 桌面图标（180×180）
│  ├─ favicon.svg
│  └─ robots.txt
├─ scripts/
│  ├─ process_tree_image.py         # 从「圣诞树图片.jpg」生成 public/hand-tree.webp
│  ├─ process_mascot_image.py       # 从 scripts/nailong-source.jpg 抠出透明底吉祥物 public/nailong.webp
│  ├─ generate_social_assets.py     # 生成 og-cover.png 与 apple-touch-icon.png
│  └─ backup-content.mjs            # 备份公开用户内容与图片到 backup/（npm run backup:content）
├─ backup/                          # 公开用户内容快照（content.json + media/ 图片，随仓库同步到 GitHub）
├─ src/
│  ├─ main.tsx / App.tsx            # 入口与路由（/admin → 管理后台，其余 → 首页）
│  ├─ pages/
│  │  ├─ Home.tsx                   # 首页：开场、树、挂饰、入口、统计、音乐、访问记录
│  │  ├─ Admin.tsx                  # 后台登录与导航
│  │  └─ admin/
│  │     ├─ AdminOverview.tsx       # 概览统计与访问图表
│  │     ├─ AdminLetters.tsx        # 私人信件
│  │     ├─ AdminContent.tsx        # 挂饰、照片、手绘管理
│  │     ├─ AdminGifts.tsx          # 礼物盒管理
│  │     └─ AdminSettings.tsx       # 网站设置与访问密码
│  ├─ components/
│  │  ├─ HandTreeArt.tsx            # 手绘树主体（透明树 PNG + 光晕 + 暖灯 + 心愿灯 + 雪地）
│  │  ├─ ChristmasTree.tsx          # 舞台：挂饰层、礼物盒、红色信箱
│  │  ├─ AddOrnamentModal.tsx       # 4 步添加挂饰向导（选挂饰 / 上传照片或手绘 / 写心意 / 选位置）
│  │  ├─ MemoryCardModal.tsx        # 挂饰成功后的拆礼物动画 + 专属圣诞纪念卡弹窗
│  │  ├─ SlotPicker.tsx             # 无限位置选位器
│  │  ├─ PhotoCropper.tsx           # 拍立得 1:1 裁剪器
│  │  ├─ DrawingPad.tsx             # Canvas 在线画板
│  │  ├─ OrnamentArt.tsx            # 挂饰 SVG 图形（星星、铃铛、姜饼人等）
│  │  ├─ OrnamentDetailModal.tsx    # 挂饰 / 照片详情弹窗
│  │  ├─ MailboxModal.tsx           # 私人信箱写信弹窗
│  │  ├─ GiftsModal.tsx             # 礼物盒弹窗
│  │  ├─ IntroOverlay.tsx           # 开场动画
│  │  ├─ MenuDrawer.tsx             # 右上角菜单抽屉
│  │  ├─ MusicControl.tsx           # 音乐播放控制
│  │  ├─ AccessGate.tsx             # 访问密码门
│  │  ├─ SkyBackground.tsx          # 星空 / 飘雪 / 流星 Canvas
│  │  ├─ Modal.tsx / Toast.tsx / Icons.tsx / GlobalDefs.tsx
│  ├─ lib/
│  │  ├─ config.ts                  # 环境变量读取、默认设置、挂饰目录、默认礼物
│  │  ├─ backend.ts                 # 根据是否配置 Supabase 选择后端
│  │  ├─ supabaseBackend.ts         # Supabase 云端模式实现
│  │  ├─ localBackend.ts            # 本地预览模式实现（localStorage）
│  │  ├─ handTree.ts                # 手绘树几何数据、灯珠、心愿灯位置
│  │  ├─ slots.ts                   # 悬挂位置：精选位置 + 无限生成 + 防重叠
│  │  ├─ music.ts                   # Web Audio 八音盒 / 外链音乐引擎
│  │  ├─ types.ts / utils.ts
│  │  ├─ fx.ts                      # 按钮点击星光等小特效（尊重「减少动态效果」）
│  │  ├─ memoryCard.ts              # 专属圣诞纪念卡：12 种挂饰主题与 1080×1440 Canvas 绘制
│  └─ styles/
│     ├─ base.css / home.css / modals.css / admin.css
└─ README.md
```

---

## 四、本地运行（5 分钟看到效果）

### 环境要求

- Node.js 18 或更高版本（推荐 20 / 22 / 24）与 npm
- 可选：Python 3.10+ 与 Pillow（仅在重新生成手绘树或分享封面素材时需要）

### 启动

```powershell
# 在项目根目录 E:\圣诞树网站 下执行
npm install
npm run dev
```

打开终端提示的地址（默认 `http://localhost:5173/`）。

### 本地预览模式（无需任何账号）

如果项目根目录没有 `.env.local`，或者 `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` 仍为示例占位符，网站会自动进入**本地预览模式**：

- 所有数据（挂饰、照片、手绘、私信、礼物、访问统计、设置、访问密码）真实保存在当前浏览器的 `localStorage` 中，刷新不丢失，但换浏览器 / 换设备不会同步。
- 页面底部会显示提示：「本地预览模式：数据保存在此浏览器，配置 Supabase 即可上线」。
- 管理员后台地址：`http://localhost:5173/admin`
  - 演示邮箱：`admin@local.test`
  - 演示密码：`christmas2026`
- 想清空本地演示数据：浏览器开发者工具 → Application → Local Storage → 删除 `leighton_christmas_local_v1`（以及 `leighton_admin_session_local`）后刷新。

### 常用命令

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 启动开发服务器（默认 5173 端口） |
| `npm run typecheck` | TypeScript 类型检查（`tsc --noEmit`） |
| `npm run build` | 类型检查 + 生产构建，产物输出到 `dist/` |
| `npm run preview` | 本地预览生产构建结果 |
| `npm run backup:content` | 把公开用户内容（公开挂饰与祝福、拍立得照片、手绘、礼物盒、网站设置）及图片备份到 `backup/`，用于同步到 GitHub 长期保存 |
| `python scripts/process_tree_image.py` | 由 `圣诞树图片.jpg` 重新生成 `public/hand-tree.webp` |
| `python scripts/process_mascot_image.py` | 由 `scripts/nailong-source.jpg` 重新抠出密码门吉祥物 `public/nailong.webp` |
| `python scripts/generate_social_assets.py` | 重新生成 `public/og-cover.png` 与 `public/apple-touch-icon.png` |

> 提示：Windows PowerShell 5.1 不支持 `python - <<'PY'` 这种 heredoc 写法，请把代码写成 `.py` 文件再运行。

---

## 五、上线部署完整教程

下面按顺序从零部署到 `https://你的项目.vercel.app`，全部使用免费方案即可完成。整个过程约 20~30 分钟。

### 0. 你需要准备的账号

1. [GitHub](https://github.com/) 账号（免费）——存放代码
2. [Supabase](https://supabase.com/) 账号（免费）——数据库、身份验证、图片存储
3. [Vercel](https://vercel.com/) 账号（免费）——网站托管与 HTTPS
4. 可选：自己购买的域名（不买也可以使用 `*.vercel.app` 网址）

---

### 1. 创建 GitHub 仓库并上传代码

1. 登录 GitHub → 右上角 `+` → **New repository**。
2. Repository name 填 `leighton-christmas-tree`（可自定义），选择 **Public** 或 **Private** 都可以，**不要**勾选 Add a README / .gitignore / license（项目里已经有了），点击 **Create repository**。
3. 在项目根目录打开终端，执行：

```powershell
git init
git add .
git commit -m "feat: Leighton's Christmas Tree initial version"
git branch -M main
git remote add origin https://github.com/<你的GitHub用户名>/leighton-christmas-tree.git
git push -u origin main
```

> `.gitignore` 已经忽略 `node_modules`、`dist`、`.env.local` 等文件；**不要把 `.env.local`、数据库密码或 `service_role` key 上传到 GitHub**。
>
> 如果本机尚未配置 Git 用户名邮箱，先执行：
> `git config --global user.name "你的名字"` 和 `git config --global user.email "你的邮箱"`。

---

### 2. 创建 Supabase 项目

1. 登录 [supabase.com](https://supabase.com/) → **New project**。
2. 填写：
   - **Project name**：例如 `leighton-christmas`
   - **Database Password**：设置一个强密码并妥善保存（这是数据库管理密码，不是网站访问密码）
   - **Region**：推荐选择离国内较近的 `Southeast Asia (Singapore)` 或 `Northeast Asia (Tokyo)`（以控制台实际可选为准）
3. 点击 **Create new project**，等待约 1~2 分钟初始化完成。
4. 在项目左侧 **Project Settings → API**（新版控制台可能是 **Data API** / **API Keys**）中记录两个值：
   - **Project URL**：形如 `https://abcdefghijklm.supabase.co`
   - **anon public key**（新版控制台可能叫 **Publishable key**）：形如 `eyJhbGci...` 或 `sb_publishable_...`
   - 两者都可以写进前端环境变量。**绝对不要复制 `service_role` / `Secret key` 到前端或 `VITE_` 变量中**。

---

### 3. 初始化数据库与图片存储（Storage）

1. 打开 Supabase 控制台左侧 **SQL Editor** → **New query**。
2. 打开项目里的 `supabase/schema.sql`，全选复制，粘贴到 SQL Editor，点击 **Run**。
3. 看到 `Success. No rows returned` 或成功提示即可。脚本可重复执行，不会删除已有业务数据。

这一步会自动完成：

| 内容 | 说明 |
| --- | --- |
| 全部数据表 | `profiles`、`ornaments`、`private_messages`、`photos`、`drawings`、`gifts`、`site_settings`、`site_secrets`、`visits`，以及仅保留历史数据的 `messages`、`likes` |
| 索引与约束 | 挂饰位置唯一部分索引（`hidden = false` 时 slot 唯一）、`slot >= 0` 无上限约束、创建时间索引、回信查询码唯一索引 `lookup_code` 等 |
| 行级安全策略 RLS | 所有表启用 RLS；`private_messages` 无任何匿名读策略，仅管理员可读写；访客只能凭随机回信查询码调用 `get_letter_reply()` 读取自己那一封的回信；`ornaments` / `photos` / `drawings` 仅公开且未隐藏内容可读；写入全部经过受控 RPC |
| 公开视图 `public_ornaments` | 把私密挂饰脱敏为 `secret`，不泄露昵称、祝福、照片与手绘 |
| RPC 函数 | `get_public_stats()`、`get_public_gifts()`、`create_ornament(...)`、`send_letter(...)`、`get_letter_reply(...)`、`record_visit(...)`、`verify_site_password(...)`、`admin_set_site_password(...)` |
| 触发器 | 新 Auth 用户自动创建 `profiles` 记录（`role = 'guest'`） |
| 默认数据 | 网站设置默认值、4 份默认礼物（第三份默认在 `2026-12-25T00:00:00+08:00` 解锁） |
| Storage 存储桶 | 公开桶 `public-media`（照片 / 手绘 / 礼物图片，公开读、任何人可上传、仅管理员可删）与私有桶 `private-letters`（任何人可上传、仅管理员可读可删）；大小上限 5 MB，仅 JPG / PNG / WebP |
| Realtime | 将 `ornaments`、`private_messages`、`site_settings`、`gifts` 加入 Realtime publication，实现多人实时刷新 |
| 公开留言清理 | 删除匿名读取留言 / 点赞的策略、删除 `message_wall` 视图与 `toggle_message_like` 函数；`send_letter` 拒绝 `public` 类型 |

**如果 SQL Editor 对 `storage.buckets` / `storage.objects` 报权限错误**（极少数 Supabase 版本/权限配置下可能出现），请在控制台手动配置一次：

1. 左侧 **Storage** → **New bucket**：
   - 新建 `public-media`，勾选 **Public bucket**，file size limit 设为 `5 MB`，允许 MIME：`image/jpeg, image/png, image/webp`
   - 新建 `private-letters`，**不要**勾选 Public，其余同上
2. 在 **Storage → Policies** 手动添加与脚本等价的策略：
   - `public-media`：`INSERT` 允许 `anon, authenticated`；`SELECT` 允许 `anon, authenticated`；`DELETE` 仅允许 `authenticated` 且 `public.is_admin()`
   - `private-letters`：`INSERT` 允许 `anon, authenticated`；`SELECT` / `DELETE` 仅允许 `authenticated` 且 `public.is_admin()`
3. 其余表与函数只要 SQL Editor 中主体脚本执行成功即可。

完成后可在 **Table Editor** 看到 `site_settings` 已有默认设置、`gifts` 已有 4 条默认礼物。

---

### 4. 配置环境变量

#### 本地开发环境

在项目根目录新建文件 `.env.local`（可从 `.env.example` 复制）：

```env
VITE_SUPABASE_URL=https://你的项目ref.supabase.co
VITE_SUPABASE_ANON_KEY=你的anon公钥
```

保存后重新执行 `npm run dev`。如果配置正确：

- 页面底部不再出现「本地预览模式」提示；
- 打开 `/admin` 时邮箱输入框默认为空（不再预填演示邮箱）；
- 后台「网站设置 → 管理员与运行环境」显示「Supabase 云端模式」。

> 注意：`VITE_*` 开头的变量会被打包进前端代码，只能放 Supabase 的 anon / publishable 公钥；数据库密码、`service_role` key 绝不能出现在这里。
>
> 修改 `.env.local` 后必须重启 `npm run dev` 才会生效。

#### Supabase Auth 地址设置（推荐）

Supabase 控制台 → **Authentication → URL Configuration**：

- **Site URL**：先填 `http://localhost:5173`，部署后再改成你的正式网址，例如 `https://leighton-christmas.vercel.app` 或自定义域名。
- **Redirect URLs**：加入 `http://localhost:5173/**` 和你的正式网址 `https://你的域名/**`。

本项目管理员登录使用邮箱 + 密码（`signInWithPassword`），不依赖第三方登录跳转，但正确设置 Site URL 有助于后续扩展与邮件链接。

---

### 5. 创建管理员账号

管理员使用 Supabase Auth 的邮箱 + 密码登录，无需注册页面。

1. Supabase 控制台 → **Authentication → Users → Add user → Create new user**。
2. 填写你的**管理员邮箱**与**强密码**，建议勾选 **Auto Confirm User**（自动确认邮箱，否则需要先去邮箱点确认链接）。
3. 创建后，触发器会在 `public.profiles` 中自动生成一条 `role = 'guest'` 的记录。
4. 打开 **SQL Editor → New query**，执行（把邮箱换成你自己的）：

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'your-email@example.com');
```

5. 看到 `UPDATE 1` 即成功。以后用这个邮箱和密码登录 `https://你的域名/admin`。

> 为什么这样安全：后台所有读写都依赖数据库 RLS 中的 `public.is_admin()`（检查 `auth.uid()` 对应 `profiles.role = 'admin'`）。普通访客即使知道 `/admin` 地址、即使拿到 anon key 直接调接口，也读不到私人信件、改不了数据。
>
> 若执行 `UPDATE 0`：先确认邮箱拼写一致，并确认第 3 步勾选了自动确认；如果 `profiles` 里没有对应记录，请检查 SQL 脚本中的 `on_auth_user_created` 触发器是否已执行。

---

### 6. 部署到 Vercel

1. 先把第 1 步的代码推送到 GitHub（如果修改过代码，执行 `git add . && git commit -m "..." && git push`）。
2. 登录 [vercel.com](https://vercel.com/) → **Add New → Project**。
3. 在 Git 仓库列表中找到你的 `leighton-christmas-tree`，点击 **Import**（首次需要授权 Vercel 访问 GitHub）。
4. 配置项目：
   - **Framework Preset**：`Vite`（通常会自动识别）
   - **Root Directory**：`./`（保持默认）
   - **Build Command**：`npm run build`
   - **Output Directory**：`dist`
   - **Install Command**：`npm install`
5. 展开 **Environment Variables**，添加两条（Production、Preview、Development 三个环境都建议勾选）：

   | Name | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | `https://你的项目ref.supabase.co` |
   | `VITE_SUPABASE_ANON_KEY` | 你的 anon public / publishable key |

6. 点击 **Deploy**，等待 1~2 分钟。成功后 Vercel 会给出网址，例如 `https://leighton-christmas.vercel.app`。
7. 打开网址验证：
   - 页面正常显示手绘圣诞树与开场动画；
   - 页面底部**没有**「本地预览模式」提示；
   - 打开 `https://你的网址/admin` 可用管理员账号登录；
   - 在网站挂一个测试挂饰，然后到 Supabase → Table Editor → `ornaments` 表应看到新记录；照片上传后 `photos` 表与 Storage `public-media` 桶应出现对应文件。
8. 最后把 Supabase → Authentication → URL Configuration 的 **Site URL** 改成你的正式网址，并把 `https://你的网址/**` 加入 Redirect URLs。

> `vercel.json` 已经配置了 `/admin` 与 `/admin/*` 到 `/index.html` 的重写规则，因此在 `/admin` 页面直接刷新或收藏也不会有 404。

### 6.1 备选：使用 Netlify 免费部署

如果在 Vercel 遇到 +86 手机验证收不到短信等问题，可以改用同样免费的 Netlify。本项目已内置 `netlify.toml`（构建命令 `npm run build`、发布目录 `dist`、`/admin` 路由重写），旧线上网址为 `https://leightons.netlify.app`（免费版每月 300 积分，积分用尽后会自动暂停部署，需等下个计费周期，详见 6.2 的 GitHub Pages 方案）。

1. 打开 https://app.netlify.com/ ，选择 **Continue with GitHub** 登录（首次会自动创建账号）；
2. 若仓库列表为空，先在 https://github.com/apps/netlify/installations/new 安装 Netlify GitHub App（Repository access 选择 **All repositories** 或 **Only select repositories** 并勾选 `leighton-christmas`）；
3. Netlify 控制台 → **Add new project → Import from Git**，选择 `Maijiajian/leighton-christmas`；
4. Build command 保持 `npm run build`（会自动读取 `netlify.toml`），Environment variables 添加：
   - `VITE_SUPABASE_URL`：你的 Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY`：你的 anon public / publishable key
5. 点 **Deploy / Start building**；部署完成后网址为 `https://你的项目名.netlify.app`。
6. **重要：把站点改为公开可见** —— 新项目默认是 Private，其他人访问会返回 401。进入项目 **Manage → Who can see it → Edit visibility**，选择 **Public → Save**，并确认 Production visibility 与 Deploy Preview visibility 均为 Public。
7. 以后修改代码后 `git push` 到 GitHub `main` 分支，Netlify 会自动重新构建并上线。

> Netlify 免费版会在页面右下角显示一个小的「Powered by Netlify」徽标；本项目的移动端样式已为其预留底部空间，不会遮挡挂饰底栏、统计条和弹窗按钮。如需彻底去除该徽标，需要升级 Netlify 付费套餐或改用自定义域名方案。

### 6.2 备选：使用 GitHub Pages 免费部署（当前线上采用）

Vercel / Netlify 都需要手机短信验证或按额度计费，GitHub Pages 只用 GitHub 账号即可、完全免费不限流量，当前线上网址为 `https://maijiajian.github.io/`（站点发布在独立仓库 [Maijiajian/maijiajian.github.io](https://github.com/Maijiajian/maijiajian.github.io)，与源码仓库分开，因此历史里不会塞进构建产物）。

1. 登录 GitHub，新建一个**公开**仓库，名字必须等于 `<你的 GitHub 用户名>.github.io`（例如 `Maijiajian/maijiajian.github.io`）；
2. 在本地把环境变量写在 `.env.local`（`VITE_SUPABASE_URL`、`VITE_SUPABASE_ANON_KEY`），执行 `npm run build`；
3. 执行 `powershell -File scripts/publish-pages.ps1`：脚本会把 `dist/` 复制到临时目录、生成 `.nojekyll` 并把 `index.html` 另存为 `404.html`，再强推到这个仓库的 `main` 分支；
4. 仓库 **Settings → Pages → Build and deployment** 里确认 Source 为 **Deploy from a branch**、Branch 为 `main` + `/ (root)`；保存后 1~3 分钟即可访问 `https://<用户名>.github.io/`；
5. 以后修改代码只要重新 `npm run build` + 再跑一次上面的脚本即可更新。

说明：

- GitHub Pages 是纯静态托管，不能自定义 HTTP 响应头，所以 `index.html` 里内置了同名 CSP 的 `<meta http-equiv="Content-Security-Policy">` 兜底（`frame-ancestors` 只能走响应头，meta 里不支持）；`netlify.toml` / `vercel.json` 的响应头仍然在对应平台生效。
- 没有重写规则，`/admin` 直接刷新时会返回 `404.html`（内容就是 `index.html`），前端路由会正常渲染管理后台，浏览器地址仍是 `/admin`。
- 免费账户要求仓库公开、单仓库体积 < 1GB、每月构建/流量有软上限（个人站点远远用不到）。
- 页面右下角没有托管商徽标，比 Netlify 免费版更干净。
- **更新后手机上仍看到旧版？** GitHub Pages 给 HTML 的响应头是 `Cache-Control: max-age=600`（10 分钟），微信内置浏览器还会把它缓存更久。`index.html` 里已经加了 `no-cache / no-store` 的 meta 让微信尽快回源；真要立刻看新版，在链接后面加个版本参数即可绕过缓存，例如 `https://maijiajian.github.io/?v=2`（参数不影响功能），或在微信里点右上角「… → 在默认浏览器中打开」。以后每次发新版，重新分享的链接顺手带个 `?v=日期` 最稳。

---

### 7. 绑定自定义域名

如果你已经购买了域名（例如 `example.com`）：

#### 7.1 GitHub Pages（当前线上站点）

1. 去域名注册商完成**实名认证**（阿里云 / 腾讯云 .com 都需要，未实名会被 Serverhold 无法解析）；指向 GitHub Pages 不需要 ICP 备案。
2. 打开 https://github.com/Maijiajian/maijiajian.github.io/settings/pages ，在 **Custom domain** 里填你的域名（推荐填根域名 `example.com`）并 **Save**；这会自动在仓库里生成一个内容为该域名的 `CNAME` 文件（也可以自己在发布仓库根目录加 `CNAME`）。
3. 到域名注册商处添加解析记录：
   - 根域名 `@`：添加 **4 条 A 记录** → `185.199.108.153`、`185.199.109.153`、`185.199.110.153`、`185.199.111.153`
   - `www`：添加 **CNAME 记录** → `maijiajian.github.io`
4. 等待解析生效（通常 10 分钟~2 小时），回到 Pages 设置页等 DNS check 通过后勾选 **Enforce HTTPS**。
5. 因为仓库是 `Maijiajian/maijiajian.github.io`，绑定自定义域名后 `https://maijiajian.github.io/` 会自动跳转到你的新域名。
6. 换域名后记得回到 Supabase → Authentication → URL Configuration 更新 **Site URL** 与 Redirect URLs，并把 `index.html` 里的 `og:image` 改成 `https://你的域名/og-cover.png`。
7. 以后若想搬到国内托管（需要备案）或 Vercel/Netlify，只要把 DNS 记录改到新的托管商即可，域名本身不受影响。

#### 7.2 Vercel

1. Vercel 项目 → **Settings → Domains** → 输入域名 → **Add**（建议同时添加 `example.com` 和 `www.example.com`，另一个会自动重定向到主域名）。
2. 按 Vercel 页面提示到你的域名注册商（阿里云、腾讯云、Cloudflare、Namecheap 等）配置 DNS：
   - 根域名 `example.com`：添加 **A 记录** `@` → Vercel 给出的 IP（常见为 `76.76.21.21`，**请以 Vercel Domains 页面实际显示的记录为准**，Vercel 可能会调整）
   - `www` 子域名：添加 **CNAME 记录** `www` → `cname.vercel-dns.com`（或 Vercel 页面提示的目标）
   - 推荐将 DNS 服务托管到 Cloudflare 或使用注册商自带解析，等待生效（通常几分钟，最长 24~48 小时）。
3. 在 Vercel 的 Domains 页面等待状态变为 **Valid Configuration**，HTTPS 证书会自动签发（Let's Encrypt）。
4. 回到 Supabase → Authentication → URL Configuration，把 **Site URL** 与 Redirect URLs 更新为新域名。
5. 可选：打开 `index.html`，把 `og:image` 改成带域名的绝对地址 `https://你的域名/og-cover.png`，并添加 `<meta property="og:url" content="https://你的域名/" />`，重新 `git push` 部署，分享卡片兼容性更好。
6. 注意：国内域名指向 Vercel 后，部分网络环境下访问速度可能不稳定；如果主要给微信 / 国内朋友使用，可按需考虑国内备案与国内静态托管，或直接使用 `*.vercel.app` 地址。

---

### 8. 微信 / QQ 分享配置

项目已经在 `index.html` 里内置分享相关的 meta 标签：

- `title`：`Leighton's Christmas Tree`
- `description`：网站简介
- `og:type` / `og:title` / `og:description` / `og:image`（`/og-cover.png`，1200×630）
- `twitter:card = summary_large_image`
- `theme-color`、`favicon.svg`、`apple-touch-icon.png`

分享封面与图标已由脚本生成好（`public/og-cover.png`、`public/apple-touch-icon.png`）。想换成自己的图：

- 直接替换 `public/og-cover.png`（建议保持 1200×630 PNG/JPG），或修改 `scripts/generate_social_assets.py` 后重新运行；`apple-touch-icon.png` 建议 180×180。
- 如果换过 `圣诞树图片.jpg`，先运行 `python scripts/process_tree_image.py` 生成新的 `public/hand-tree.webp`，再运行 `python scripts/generate_social_assets.py` 更新分享封面。

实际分享时：

- **QQ / Telegram / Discord / 飞书 / Slack** 等平台通常能正确读取 Open Graph 标签，显示标题、描述与 `og-cover.png` 封面。
- **微信**：普通微信个人分享不会严格读取 `og:image` 与 `og:description`，通常显示页面 `<title>` 与链接；部分情况下会抓取页面首图作为缩略图，并由微信缓存。
  - 如果分享后标题或封面没有更新：尝试在链接后临时加一个查询参数（如 `?v=2`）改变 URL，或等待微信缓存刷新，并确认 `index.html` 已更新且重新部署。
  - 如果希望微信内分享卡片**完全自定义**（自定义标题、描述、缩略图），需要已认证的**微信公众号** + 微信 JS-SDK 的服务端签名接口（access_token / jsapi_ticket），并配置公众号「JS 接口安全域名」。当前项目未包含微信 JS-SDK 签名后端，这是一项可选扩展，需要额外部署一个小接口并在前端调用 `wx.updateAppMessageShareData`。
  - 最稳妥的分享方式：直接把你的网址发到微信好友 / 群 / 朋友圈，链接可点击进入；也可以使用 `og-cover.png` 作为配图，另外发送一张图片与链接。
- 测试工具：微信开发者工具或各平台的链接预览调试工具；Telegram 可用 `@WebpageBot` 刷新缓存；Facebook 可用 Sharing Debugger。

---

### 9. 网站更新与维护

#### 日常内容维护（无需改代码，直接进后台）

登录 `https://你的域名/admin`：

- **礼物盒**：新增 / 修改 / 删除礼物，上传礼物图片，设置定时解锁时间（例如 `2026-12-25 00:00`），调整排序与启用状态。
- **网站设置**：修改中英文站名、主题、标语、首页祝福文字、背景音乐链接、开场动画开关。
- **访问密码**：启用后朋友需要输入密码才能进站；随时可更新或关闭；忘记密码也可以直接在后台关闭后重设。
- **私人信件**：查看新私信、查看附图、标记已读 / 未读、删除。
- **植树人回信**：在「私人信件」里点「写回信」即可回复；朋友凭寄信成功页上的 12 位「回信查询码」在「私人信箱 → 查看植树人回信」读取。回信可随时修改或删除，回信后信件会自动标记为已读；后台可按「待回信 / 已回信」筛选。
- **挂饰与照片**：隐藏或删除不当内容、移动挂饰到新的空位、审核照片与手绘。
- **概览**：查看累计访问、独立访客、最近 7 天访问量与最近访问记录。

#### 代码更新

```powershell
# 修改代码后
git add .
git commit -m "update: 描述你的改动"
git push
```

Vercel 会自动触发新一轮构建并上线（通常 1~2 分钟内生效）。如果修改了 `VITE_` 环境变量，需要到 Vercel → Settings → Environment Variables 更新后重新部署（Deployments → 最新部署右侧菜单 → Redeploy）。

#### 数据库更新

如果以后修改了 `supabase/schema.sql`，在 Supabase SQL Editor 重新执行整个脚本即可。脚本是幂等的，会重建策略与函数，不会删除已有挂饰、信件、礼物等数据。**从旧版本升级到「植树人回信」时请务必重新执行一次 `supabase/schema.sql`**：脚本会自动为 `private_messages` 增加 `reply`、`replied_at`、`lookup_code` 字段并为旧信补发查询码，同时重建 `send_letter` 与 `get_letter_reply` 函数。**修改前建议备份**：

- Supabase → **Database → Backups**（视套餐提供自动备份）；
- 或 Table Editor 中逐表导出 CSV，重要数据可定期导出 `private_messages`、`ornaments`、`photos`、`drawings`、`gifts`。

#### 公开用户内容备份（同步到 GitHub）

想把朋友留下的公开内容（公开挂饰与祝福、拍立得照片、手绘作品、礼物盒、网站设置）随仓库保存到 GitHub 时，在项目根目录执行：

```powershell
npm run backup:content
git add backup
git commit -m "backup: 同步公开用户内容"
git push
```

- 脚本 `scripts/backup-content.mjs` 读取 `.env.local` 里的 `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`，用公开接口拉取数据，并把公开图片下载到 `backup/media/photos/`、`backup/media/drawings/`、`backup/media/gifts/`；
- 文本快照写入 `backup/content.json`（每次刷新 `generated_at`，图片内容没变会自动跳过，只写入新增或变化的图片）；
- **不会**备份私人信件、私信图片、访问明细等仅植树人可见的数据；私密挂饰在快照里只保留脱敏占位信息（`type: "secret"`）；
- 详细说明见 `backup/README.md`。注意 `backup/` 会进入公开仓库，请确认只备份愿意公开的内容。

#### 安全与账号维护

- 不要泄露或提交 `.env.local`、数据库密码、`service_role` key。
- 定期更新管理员密码（Supabase Authentication → Users → 对应用户 → Reset password / Update password）。
- 若要更换管理员：把原账号 `profiles.role` 改回 `guest`，给新账号执行第 5 步的 `update ... set role='admin'`。
- 如怀疑 anon key 泄露：可在 Supabase API Keys 中轮换 key，并同步更新 Vercel 环境变量重新部署（RLS 仍然会保护私密数据）。
- 上传限制：图片前端会压缩，Storage 单文件上限 5 MB；文字长度在界面与数据库均有校验。

---

## 六、数据库与权限设计

### 数据表一览

| 表 | 用途 | 关键字段 | 匿名访客权限 |
| --- | --- | --- | --- |
| `profiles` | 管理员身份（关联 `auth.users`） | `id`, `display_name`, `role` (`admin`/`guest`) | 无 |
| `ornaments` | 树上的挂饰 | `type`, `nickname`, `blessing`, `visibility` (`public`/`private`), `slot`, `photo_url`, `drawing_url`, `media_path`, `hidden` | 仅能读取 `public` 且 `hidden = false`；创建只能通过 `create_ornament` RPC |
| `private_messages` | 私人信箱 | `nickname`, `contact`, `title`, `content`, `image_path`, `visibility` (`private`/`anonymous`), `is_read`, `reply`, `replied_at`, `lookup_code` | **无任何读策略**；只能通过 `send_letter` 写入；仅管理员可读 / 改 / 删；访客只能凭 `lookup_code` 调用 `get_letter_reply()` 读到该封的标题 / 正文 / 回信 |
| `photos` | 拍立得照片记录 | `nickname`, `caption`, `image_url`, `storage_path`, `ornament_id`, `hidden` | 仅公开且未隐藏可读；随 `create_ornament` RPC 写入 |
| `drawings` | 手绘作品记录 | `nickname`, `title`, `image_url`, `storage_path`, `ornament_id`, `hidden` | 同上 |
| `gifts` | 礼物盒 | `title`, `description`, `content_type`, `content`, `image_url`, `link_url`, `unlock_at`, `is_active`, `sort_order` | 表本身仅管理员可读；前台通过 `get_public_gifts()` 脱敏读取启用礼物 |
| `site_settings` | 网站设置 | `key`, `value` (jsonb), `is_public` | 仅 `is_public = true` 的键可读；仅管理员可改 |
| `site_secrets` | 访问密码哈希等 | `key`, `value` (BCrypt) | 无任何策略，只有 SECURITY DEFINER RPC 可访问 |
| `visits` | 访问统计 | `visitor_id`, `path`, `referrer`, `created_at` | 仅管理员可读；写入只能经 `record_visit` RPC |
| `api_rate_limits` | 公开接口限流计数 | `action`, `client_key`（来源 IP）, `window_start`, `hits` | 无任何策略、无表级权限，只有 SECURITY DEFINER 限流函数可访问 |
| `messages`, `likes` | 旧版公开留言与点赞（已下线） | 旧数据 | 无匿名读写策略；仅管理员可查看历史数据 |

### 视图与 RPC

- `public.public_ornaments`：公开挂饰视图，私密挂饰会被替换为 `type = 'secret'` 且昵称 / 祝福 / 图片为 `null`，保护私密心愿。
- `get_public_stats()`：返回 `lights`、`ornaments`、`photos`、`drawings`、`visits`、`unique_visitors`（均为真实数据库统计）。
- `get_public_gifts()`：返回启用中的礼物，按 `sort_order` 排序并计算 `is_unlocked`。
- `create_ornament(...)`：校验昵称 / 祝福 / 位置 / 类型 / 媒体路径，在事务内占用 slot（唯一部分索引防止并发抢位），写入 ornaments / photos / drawings；不再写入任何公开留言。
- `send_letter(...)`：仅接受 `private` / `anonymous`，`public` 会直接报错；写入 `private_messages` 并返回 `{ id, lookup_code }`（12 位随机回信查询码）。
- `get_letter_reply(p_code)`：按回信查询码返回该封信的 `title`、`content`、`created_at`、`reply`、`replied_at`；不返回联系方式与图片路径，也无法列出其他信件。
- `record_visit(...)`：记录访问路径、UA、来源；前端每个浏览器会话只记录一次。
- `verify_site_password(...)` / `admin_set_site_password(...)`：访问密码的 BCrypt 校验与管理员设置。
- `enforce_rate_limit(action, limit, window_seconds)`：内部限流函数（不对外暴露），被上面的公开 RPC 调用；按来源 IP 在时间窗口内计数，超限时抛出 `rate_limited`，前端提示「操作有点频繁啦，休息一小会儿再试试吧。」
- 已删除：`toggle_message_like`（旧点赞 RPC）、`message_wall` 视图（旧公开留言视图）。

### 安全加固

- **接口限流**（`api_rate_limits` + `enforce_rate_limit`，按来源 IP）：猜访问密码 12 次 / 10 分钟；寄信 8 封 / 10 分钟；创建挂饰 20 个 / 10 分钟；查询回信 40 次 / 10 分钟；记录访问 240 次 / 10 分钟。
- **图片地址限制**：`create_ornament` 只接受本网站 Supabase `public-media` 公开桶里的图片地址（`https://<项目>.supabase.co/storage/v1/object/public/public-media/...`），`media_path` 也只允许 `photos/`、`drawings/`、`gifts/` 下的文件名，防止挂上外链或追踪像素。
- **链接校验**：礼物盒的惊喜网页链接、音乐链接只允许 `https://` / `http://`（工具栏与弹窗都做了校验），避免 `javascript:` 之类的危险协议。
- **HTTP 安全响应头**（`netlify.toml` 与 `vercel.json`）：严格 CSP（只允许本站脚本、本站与 Supabase 接口），以及 `X-Content-Type-Options`、`X-Frame-Options`、`Referrer-Policy`、`Permissions-Policy`、`frame-ancestors 'none'`。
- **数据库权限**：所有表开启 RLS，匿名用户只能读取公开内容；私人信件表没有任何匿名读策略；投稿写入全部走受控 SECURITY DEFINER RPC。
- **隐私脱敏**：公开视图会把私密挂饰替换为 `secret`；`get_letter_reply` 只返回标题 / 正文 / 回信，不返回联系方式与图片路径。

### 性能优化

- **星空背景降载**（`src/components/SkyBackground.tsx`）：限制在 30fps、DPR 上限 1.5（手机）/ 1.75（桌面），星星与雪片数量下调；颜色写成常量 + `globalAlpha` 控制明暗，避免每帧为每颗粒子拼接 rgba 字符串；小星星不再绘制外圈光晕；系统开启「减少动态效果」时只画静态一帧。
- **去掉全部 `backdrop-filter` 毛玻璃**：这些面板都压在会持续重绘的画布上，每帧都要重算模糊，是移动端掉帧的主因；改为更高不透明度的纯色 / 渐变背景（`--glass` 0.62 → 0.8），观感接近但几乎零成本。同时去掉 `.aurora` / `.intro-aurora` 上多余的 `blur(28px)`，以及手绘树 PNG 上的双层 `drop-shadow` 滤镜（改用 `.hand-tree-halo` 已有效果），「点亮圣诞树」的闪光动画也从改滤镜改为光晕缩放。
- **代码分割**：`/admin` 与后台 CSS 单独打包（访客不下载）；添加挂饰、礼物盒、信箱、挂饰详情这些弹窗用 `React.lazy` 按需加载；`react` 与 `@supabase` 拆成独立 vendor chunk，方便长期缓存（`vite.config.ts`）。
- **图片换成 WebP**：`public/hand-tree.webp`（230KB → 81KB）、`public/nailong.webp`（175KB → 23KB）；Netlify 对 `*.webp` / `*.png` 加一周缓存。新上传的公开图片带 `cacheControl: 31536000`（文件名是随机 UUID、不会覆盖，可以长期缓存）。
- **挂饰渲染（照片 / 手绘）**：`OrnamentFigure.tsx` 用普通 `<img loading="lazy" decoding="async">` + CSS 相框代替内嵌 `<image>` 的 SVG，省掉每个挂饰一张图层的 SVG 滤镜与解码开销；`ChristmasTree` 整棵树用 `memo`，每枚挂饰是独立的 `memo` 组件（`OrnamentNode`），Home 传给树的回调都用 `useCallback` 固定引用，因此打开弹窗、显示 toast 之类的状态变化不会让 30 多枚挂饰跟着重绘。
- **挂饰排布**：见上文「挂饰排布」——重叠的挂饰不再同时绘制（之前 34 枚挂饰有 51 对互相遮挡），并且挂饰会随数量等比缩小；`.ornament-swing` 去掉了 `will-change: transform`，避免同时维持几十个合成图层。

### 统计口径

- **已点亮灯光**（`lights`）：`ornaments` 中 `hidden = false` 的总数（公开挂饰 + 私密秘密挂饰，每枚挂饰点亮一盏灯）。
- **公开挂饰**（`ornaments`）：`hidden = false` 且 `visibility = 'public'` 的数量。
- **公开照片 / 手绘**（`photos` / `drawings`）：未隐藏、且未被私密挂饰关联的公开作品数量。
- **累计访问 / 独立访客**：`visits` 记录总数与去重 `visitor_id` 数；访客 ID 保存在浏览器 `localStorage`，每次会话只记录一次访问。
- **礼物盒**：前台显示启用礼物数量，后台显示全部礼物数量。

### 挂饰排布：让每一枚都看得见

- 舞台坐标 640×800，`src/lib/slots.ts` 中前 27 个为手工精选的位置（`HAND_SLOT_GEOMETRY`）；第 27 号之后由 `getHandSlotGeometry(index)` 用黄金分割低差异序列在 6 层笔触上生成悬挂点，索引上限 `MAX_SLOT_INDEX = 999999`。
- 真正显示时由 `layoutOrnaments(items)` 统一排布（`ChristmasTree` 用 `useMemo` 缓存结果）：
  1. 每枚挂饰按序号从小到大依次安置，优先落在自己的悬挂点；如果该点已被占，就在候选点（精选位 + 旧悬挂点 + 每 12px 的密集网格）里找离自己最近、又不会压到别人的空位。
  2. 遮挡判定用「挂饰占位框」：大号挂饰（照片 / 手绘，宽 12.4%）79.4×101.6，小号挂饰（宽 8.6%）55×68.75，顶部 26% 是细吊绳不计入遮挡；礼物盒与信箱的占位也会被主动让开，挂饰最低只垂到舞台高度的 88%，不会压到雪地上的礼物。
  3. 放不下时按 `ATTEMPTS` 的顺序逐级放宽：先在不重叠的前提下把全部挂饰等比缩小（1 → 0.48），仍然放不下才允许轻微重叠，因此挂饰越多整体越小，但每枚都完整可见、尽量不互相遮挡；`--orn-scale` 传给 CSS 控制挂饰尺寸。
  4. **提前规划（预留位置）**：第一轮还会检查「排完之后还能再放下一枚大号挂饰」（`hasRoomForNext`），满足才采用这个方案；这样任何时刻都有位置留给下一枚，新挂饰不会挤掉别人。只有在实在挤不下时才会退到第二轮，只保证当前每一枚都排得开。
  5. 新挂饰加入时只做**微调**：挂饰依次按序号安置，序号比它小的已有挂饰先排，结果与之前一致；只有在整体缩放档位变化时才会整体轻微挪动，而落在自己悬挂点上的挂饰不会动。
- 选位器 `getFreeSpotPreviews(items, newLarge, limit = 14)` 沿用同一套判定：对同一个方案（缩放 / 容差）逐个试挂，只保留「挂得下 + 挂上之后仍给下一枚大号挂饰留了位置」的点，并且两个方案判定独立（不叠加模拟），因此光点位置与「选中它之后真实落点」完全一致：实测 6 个大号光点 / 6 个小号光点加入后位移都是 0%、0 处遮挡。光点之间还会保持 26px 以上的距离，避免点歪。
- 后台「移动挂饰」也复用同一个选位器；数据库层有唯一部分索引 `ornaments_slot_unique (slot) where hidden = false`，保证同一位置不会同时挂两枚可见挂饰，隐藏的挂饰不占位。

---

## 七、素材替换与脚本说明

### 手绘圣诞树

当前主视觉使用 `public/hand-tree.webp`，它由用户提供的 `圣诞树图片.jpg` 经 `scripts/process_tree_image.py` 处理得到：

1. 读取 `圣诞树图片.jpg`；
2. 裁掉底部多余的 "Merry Christmas" 文字与地面笔触；
3. 根据与纯白的距离估算 alpha 并反算颜色去白边，生成透明背景；
4. 按舞台坐标映射（树顶 `y = 36`、横向中心 320、放大 1.38 倍）输出 960×1200 的透明 PNG。

脚本中的 `SRC_CENTER_X`、`SRC_TOP_Y`、`SRC_CROP_BOTTOM`、`TREE_TOP_STAGE`、`TREE_SCALE` 是为当前图片调好的参数。若换一张手绘树：

1. 替换根目录 `圣诞树图片.jpg`；
2. 运行 `python scripts/process_tree_image.py` 生成新的 `public/hand-tree.webp`；
3. 可能需要微调 `scripts/process_tree_image.py` 顶部的位置参数，以及 `src/lib/handTree.ts` 中的 `HAND_TREE_TIERS`（6 层笔触的上下左右坐标与颜色）、`HAND_HEART`、`HAND_LIGHT_BULBS`、`HAND_SLOT_GEOMETRY` 等几何数据，让挂饰与灯珠对齐新的笔触；
4. 运行 `python scripts/generate_social_assets.py` 更新分享封面与图标；
5. `npm run dev` 查看效果。

### 分享封面与图标

- `public/og-cover.png`（1200×630）：夜空渐变 + 手绘树 + 站名与祝福文案。
- `public/apple-touch-icon.png`（180×180）：iOS 添加到主屏幕图标。
- `scripts/generate_social_assets.py` 依赖 Pillow 与 Windows 字体（`segoesc.ttf`、`georgia.ttf`、`msyh.ttc`、`seguisb.ttf`）；其他系统运行时请把字体路径改成系统已有字体或安装相应字体。
- 也可以直接用自己的设计图替换这两个文件，无需运行脚本。

---

## 八、常见问题排查（FAQ）

**Q1：本地打开 `/admin` 提示账号或密码不正确？**
本地预览模式的演示账号固定为邮箱 `admin@local.test`、密码 `christmas2026`，注意邮箱不要写错；Supabase 模式下必须先在 Supabase Authentication → Users 创建用户，并在 SQL Editor 把 `profiles.role` 设为 `admin`（见第 5 步）。

**Q2：部署后页面一直显示「本地预览模式」？**
说明 Vercel 没有读到环境变量。检查 Vercel → Settings → Environment Variables 中 `VITE_SUPABASE_URL` 与 `VITE_SUPABASE_ANON_KEY` 是否拼写正确、是否勾选了 Production 环境，修改后需要 **Redeploy** 重新构建。本地则检查 `.env.local` 是否在项目根目录，并重启 `npm run dev`。

**Q3：上传照片或手绘失败？**
依次检查：① Supabase Storage 是否有 `public-media` 与 `private-letters` 桶及对应策略；② SQL Editor 是否完整执行了 `supabase/schema.sql`；③ 图片是否超过 5 MB；④ 浏览器控制台 / Supabase Logs 中的具体报错。部分网络环境访问 Supabase 较慢时，首次上传可能等待较久。

**Q4：管理员能看到照片记录，但预览图打不开？**
检查 `public-media` 桶是否为 Public 且 `SELECT` 策略允许 `anon, authenticated`；`private-letters` 是私有桶，后台查看时通过签名 URL 读取（有效期 1 小时）。

**Q5：为什么朋友看不到我写的私信内容？**
这是设计目标。`private_messages` 表没有任何匿名读策略，只有管理员账号登录后可读；即使直接拿 anon key 调 Supabase REST API 也会返回空或权限错误。旧版公开留言已下线。

**Q6：悬挂位置会用完吗？**
不会。前 27 个是精选位置，之后按算法无限生成新位置；选位器始终只显示 38 个互不重叠的可用光点，并随着占用情况向后扫描。实际数据库上限为 999999 个位置。

**Q7：能不能不配置 Supabase 直接上线？**
可以部署，但只能作为本地预览模式：每个访客的数据只存在各自浏览器里，互相看不到，且清理缓存就丢失。正式分享给朋友必须按第 2~6 步配置 Supabase。

**Q8：访问密码怎么重置？**
登录管理员后台 → 网站设置 → 网站访问密码：可直接更新新密码或关闭访问密码（关闭后再次启用即可重新设置）。Supabase 模式下密码哈希以键名 `site_password_hash` 存储在 `site_secrets`，不会暴露给访客。如果忘记了访问密码连首页都进不去：在 Supabase SQL Editor（以数据库所有者身份执行，会绕过 RLS）运行下面两行临时关闭访问密码，再用管理员账号进入后台重新设置：

```sql
delete from public.site_secrets where key = 'site_password_hash';
update public.site_settings set value = 'false'::jsonb, updated_at = now() where key = 'access_password_enabled';
```

**Q9：场景中的哪些文件可以安全删除？**
`dist`、`node_modules`、`.env.local` 属于本地环境文件，不提交；`圣诞树图片.jpg` 是素材源文件、`scripts/hand-tree-preview.jpg` 是处理预览图，可保留便于以后重新生成。`supabase/schema.sql` 与 `README.md` 请保留。

**Q10：`npm run build` 提示某个 chunk 超过 500 kB？**
这是 Vite 的体积提示（来自 React + Supabase SDK 打包），不影响构建产物与运行；当前构建可通过。若想消除提示，可以在 `vite.config.ts` 中配置 `build.chunkSizeWarningLimit` 或做路由级代码分割。

---

## 九、上线后自测清单

完成部署后建议按下面顺序实际走一遍：

- [ ] 手机与电脑首次打开：看到开场动画（3~5 秒自动进入，可跳过）；刷新不再重复自动播放；右上角菜单「重看开场动画」可用。
- [ ] 首页右侧 / 手机底栏有 5 个入口：添加挂饰、挂照片、手绘挂饰、树底礼物、私人信箱；页面上没有任何公开留言入口。
- [ ] 打开「添加挂饰」，挂一枚公开星星并填写祝福；树上出现挂饰；点击可查看祝福；统计「已点亮灯光」「公开挂饰」各 +1；Supabase `ornaments` 表有新记录。
- [ ] 点击「挂照片」：从手机相册选图 / 拍照 → 裁剪 → 写昵称与祝福 → 选位置 → 确认悬挂；树上出现拍立得；点击可放大查看；统计「照片」+1；`photos` 表与 `public-media` 桶有文件。
- [ ] 打开「手绘挂饰」：用鼠标或手指画一笔，测试撤销、重做、清空，保存后挂上树；`drawings` 表有记录。
- [ ] 连续添加多枚挂饰后再次选位：选位器仍能显示 38 个互不重叠的光点，且出现比 27 更大的位置编号（说明位置在延伸）。
- [ ] 打开「私人信箱」：确认只有「仅植树人可见」「匿名私信」两个选项；发送一封带图片的私信；成功页显示「你的信件已经寄出，愿这份心意被温柔收藏。」和 12 位「回信查询码」；切到「查看植树人回信」输入查询码，应显示「植树人还没有回信」。
- [ ] 登录 `/admin` → 私人信件：点「写回信」写一条回信并「寄出回信」，筛选「已回信」应 +1、未读 -1；再回到首页「私人信箱 → 查看植树人回信」输入查询码，应能读到植树人的回信；「修改回信」「删除回信」也应生效。
- [ ] 打开「树底礼物盒」：拆开已解锁礼物；第三份礼物在 2026-12-25 00:00（北京时间）前显示锁定倒计时。
- [ ] 登录 `/admin`：依次检查概览、私人信件（能读到刚才的信与图片，可标记已读、写回信）、挂饰与照片（可隐藏 / 移动 / 删除）、礼物盒（可新增 / 编辑 / 定时解锁）、网站设置（改一句祝福文字并保存，首页立即更新；可开关访问密码）。
- [ ] 开启访问密码后，用无痕窗口打开首页应显示「恭喜你发现了这一棵圣诞树」并要求输入密码；关闭后可直接进入。
- [ ] 用手机微信打开链接并分享给好友 / 群，确认无横向滚动、底部 5 个按钮可正常点击。
- [ ] Supabase 控制台确认匿名用户无法读取 `private_messages`（可用无登录的 REST 请求测试返回空 / 权限拒绝）。

---

## 许可与说明

本项目为个人专属网站，代码与素材可按需自行修改使用。默认礼物文案、站名、祝福语均可在管理员后台自行替换。
