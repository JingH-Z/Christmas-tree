# 我们写了一棵圣诞树

每人写 13 行字，拼成一棵会旋转的水粉圣诞树。点开任意半片，就能和另一位作者的文字拼成一张贺卡。

**[下载单机版 Christmas.html](https://github.com/JingH-Z/Christmas-tree/releases/latest/download/Christmas.html)** · [下载完整源码](https://github.com/JingH-Z/Christmas-tree/archive/refs/heads/main.zip)

![阿梨和小满的圣诞树](Reading.png)

## 双击体验

下载 Christmas.html，保存到电脑后用浏览器打开。图片和程序都在文件里，不需要安装软件、登录或联网。若下载的是源码 ZIP，请先解压，再双击根目录的 Christmas.html。

1. 拖动树冠旋转和调整俯角，滚轮或双指缩放。
2. 点击「新增树片」，写下昵称和 13 行文字，也可以先填入示例。前十行从 1 字递增到 10 字，最后三行各 4 字。
3. 点树片或「预览相邻两片」，用方向键或滑动翻页。点左右昵称可换人、选稿或固定一侧。左上角可保存带署名的合照。
4. 在「更多」中隐藏四份示例、管理投稿，或选择「收藏这棵圣诞树」导出当时的只读副本发给朋友。

单机版的数据保存在当前浏览器的本地存储里。原 HTML 文件不会被改写，换设备、移动文件、使用隐私窗口或清理缓存都可能导致原来的内容无法访问。请定期导出收藏版。分享原文件时，对方会从示例开始。

![四份投稿从斜上方看](Orbit30.png)

## 开发和多人使用

| 运行方式 | 数据保存位置 | 适用场景 |
| --- | --- | --- |
| 双击 Christmas.html | 当前浏览器 | 个人创作和合照 |
| npm start | 本机 demo.json | 本地开发、测试多个浏览器窗口 |
| npm run build:cloud | 自行配置的 PostgreSQL | 多位朋友通过同一网址共同投稿 |

使用 Node.js 24，运行以下命令启动本地开发服务。

```sh
npm install
npm start
```

打开 http://127.0.0.1:3015/ 。仅开发模式可通过 /?n=4 或 /?n=50 等地址测试布局。运行 npm run build 可重新生成单机版。安装 Edge 后可用 node portable-test.cjs 验证断网打开和投稿。关闭本地服务后运行 npm test 测试数据库规则和双会话同步。

多人站点需要自己的云项目和数据库。源码中未附带任何已部署站点的连接信息或真实投稿。请勿把开发服务直接暴露到公网。

### 数据与发布

- card.html、app.js 和 scene.js 分别负责界面、交互与数据、三维排版。Canvas 对共享竖轴的半平面做正交投影，按深度从后向前逐片绘制素材和正向文字。字体优先使用设备的 KaiTi、STKaiti。reference/assets 内两张半片 WebP、星星与标题 PNG 会打包到网页和离线收藏。没有 WebGL、外部字体或 CDN 依赖。
- tree.sql 定义 PostgreSQL 表、行级权限、hang 写入接口和 Realtime 发布。每个浏览器生成 32 字节随机凭据，数据库只存散列。任何持链接者都能读取昵称、作者标识和内容，请勿填写隐私。清理浏览器数据或切换设备后不能再管理原投稿。未设置账户恢复、内容审核或防刷网关，适合小范围分享。
- 作者可在「更多」中编辑或删除自己的树片。删除会清空文字和昵称，保留删除标记供增量同步。行长按 Unicode 码点计数，组合表情可能占多个字。实时推送之外也按版本号增量校对，断线时退避。阅读与编辑期间延迟更新画面。
- 「更多」中的「收藏这棵圣诞树」将当前数据和程序封装为只读 HTML。建议电脑浏览器下载，微信限制文件保存时用系统浏览器打开。每次导出只包含当时的投稿。

### Meoo CLI 0.5.9

官方指南 https://docs.meoo.com/features/cli 。在根目录安装依赖后，使用以下 PowerShell 命令。首次登录需在浏览器授权。先查看账户是否有免费资源，出现付费、升级提示时停止。

```powershell
$env:Path = "$PWD\node_modules\.bin;$env:Path"
meoo.cmd login
meoo.cmd account
Set-Location site
meoo.cmd projects create "我们写了一棵圣诞树"
meoo.cmd cloud enable --env-mode SINGLE
meoo.cmd cloud pull-env
meoo.cmd db migrate --name create_tree --sql ((Get-Content -Encoding UTF8 ..\tree.sql) -join ' ')
meoo.cmd db tables
Set-Location ..
npm run build:cloud
Set-Location site
meoo.cmd deploy --skip-build
```

只在全新项目执行创建及迁移。已绑定项目用 meoo.cmd cloud status 检查。环境变量见 site/.env.example。不要上传 .env，前端仅允许公开 URL 和 anon key。发布前确认 supabase_realtime 发布存在。以上预构建发布命令适用于 PFS。Codeup 项目需按 CLI 提示从已提交的代码构建。发布后在两个独立浏览器打开同一 HTTPS 地址，测试新增、修改、删除及离线导出。不要对正式站运行开发测试脚本，以免留下测试数据。