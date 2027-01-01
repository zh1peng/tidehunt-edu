# 潮猎 · 学海奇航 1.7.0 ｜ 教育版

这是可独立构建的 Three.js 游戏项目。保留原版的游戏逻辑、画面、音乐和存档键。语文、数学、混合模式与家长练习反馈均在本机运行。

## 本地构建

在仓库根目录使用 Node.js 22 和 npm。首次安装依赖需能访问 npm 或备有缓存。

```sh
cd source
npm ci --ignore-scripts --no-audit --no-fund
node ../pages.mjs
npm test
npm run build
```

`node ../pages.mjs` 生成上一级的 `docs/` 网页。首次从仓库检出时，保留 docs/media/voice，先运行上述网页构建命令。它校验分块、还原离线音库，网页运行时按需读取普通话语音。
`npm run build` 在 source 下生成可双击打开的 `潮猎·学海奇航.html`。美术母版、离线交付包、制作和归档工具只留在原始本地项目，package.json 中的 art、release 仅供原始项目使用。

## 静态网站

仅使用 `main` 分支的 `/docs` 作为 GitHub Pages 来源。无需构建工作流，使用支持 WebGL 2 的浏览器。网页请通过 HTTP 或 HTTPS 访问，直接打开 docs/index.html 可能被浏览器阻止读取资源。许可说明见 [NOTICE](docs/NOTICE.txt)。

计划使用私有仓库和公开网页。发布后，网站内的脚本、图片、声音及内置练习均可下载。请先检查仓库套餐、素材授权和公开范围。不要在 docs 内添加私密资料。游戏无账号和自建服务器。进度只保存在当前浏览器，文件版和网页之间不会自动迁移。
