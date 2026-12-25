# 本地运行和多人部署

只想在电脑上写一棵树，双击仓库里的 `Christmas.html` 就行。下面的步骤适合要改代码或搭建多人网页的人。

## 本地运行

安装 Node.js 24，在项目根目录运行以下命令。

```sh
npm install
npm start
```

打开 [本地预览](http://127.0.0.1:3015/)。开发服务只监听本机，默认显示四份示例。新增的投稿保存在 `demo.json`，可以开两个浏览器窗口测试同步。

想检查不同数量的树片怎样排列，可以打开 [4 片](http://127.0.0.1:3015/?n=4) 或 [50 片](http://127.0.0.1:3015/?n=50)。带 `?n=` 的页面只用来查看布局，不加载本地历史投稿。

![四片树，俯角 30°](Orbit30.png)

## 修改和测试

页面布局在 [card.html](card.html)，投稿、配对和同步逻辑在 [app.js](app.js)，树片排版、遮挡和旋转在 [scene.js](scene.js)。改完源码后重启开发服务，或运行 `npm run build` 重新生成单机版 `Christmas.html`。

浏览器测试使用 Edge。先停止开发服务，避免占用同一个端口。

```sh
npm run build
node portable-test.cjs
npm test
```

`portable-test.cjs` 会断网打开单机版，检查投稿、刷新、配对和导出。`npm test` 会检查数据库权限和两个浏览器会话之间的同步。

## 用 Meoo 部署多人版

需要自己的 Meoo 账号和云数据库。以下命令适用于 Windows PowerShell、Meoo CLI 0.5.9 和支持预构建发布的 PFS 项目。其他项目类型请参考 [Meoo CLI 指南](https://docs.meoo.com/features/cli)。

### 1. 登录并查看账户额度

在项目根目录运行过 `npm install` 后，打开 PowerShell，执行以下命令。在浏览器里完成授权后再查看额度。

```powershell
$env:Path = "$PWD\node_modules\.bin;$env:Path"
meoo.cmd login
meoo.cmd account
Set-Location site
```

### 2. 初始化新项目

以下命令只需执行一次。已有项目如果已经绑定并建好表，运行 `meoo.cmd cloud status` 核对项目后，直接跳到第 3 步。

```powershell
meoo.cmd projects create "我们写了一棵圣诞树"
meoo.cmd cloud enable --env-mode SINGLE
meoo.cmd cloud pull-env
meoo.cmd db migrate --name create_tree --sql ((Get-Content -Encoding UTF8 ..\tree.sql) -join ' ')
meoo.cmd db tables
```

确认列表中有 `public.leaves`。[tree.sql](tree.sql) 还会创建写入函数 `hang`，设置读写权限，并将表加入 `supabase_realtime` 发布。

连接信息保存在 `site/.env`。构建只需要 [示例文件](site/.env.example) 里的公开地址和匿名密钥。不要提交 `.env`，也不要把管理员密钥放进网页。

### 3. 构建和发布

接着在同一个 PowerShell 窗口中执行，起始目录是 `site`。

```powershell
Set-Location ..
npm run build:cloud
Set-Location site
meoo.cmd deploy --skip-build
```

多人版生成在 `site/dist/`，不含单机版里的示例投稿。发布后，朋友们打开同一个网址就能一起写。新版发布时只需重复这一步。

## 分享前要知道的事

拿到网址的人都能查看昵称、作者标识和投稿内容。请不要填写隐私信息。作者能在「更多」中修改或删除自己的投稿。用来管理投稿的凭据保存在浏览器里，换设备或清除浏览器数据后无法找回。

网页优先使用实时订阅，连接不可用时会定期查询更新。正在阅读或写作时收到的新投稿，会等到返回整棵树后再显示。
