# 潮猎 · 学海奇航 1.7.0 ｜ 教育版

[在线游玩](https://zh1peng.github.io/tidehunt-edu/) · [代码许可](LICENSE) · [资源与依赖声明](docs/NOTICE.txt)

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

## 运行与发布

本仓库同时维护源码和网页。使用支持 WebGL 2 的浏览器。首次打开时等待场景加载，轻触开始后启用声音。进度保存在当前浏览器，不会在设备间自动同步。

在仓库根目录执行 `python -m http.server 8080 --bind 127.0.0.1 --directory docs` 可预览 [本机网页](http://127.0.0.1:8080/)。网页使用相对路径。请通过 HTTP 或 HTTPS 加载 docs，离线游玩请打开单页成品。

GitHub Pages 从 `main` 的 `/docs` 发布。更新时运行上面的构建和测试步骤，检查并同时提交源码与生成的 docs。请勿提交本机存档、个人信息、制作母版或访问凭据。

## 许可范围

Copyright © 2027 zh1peng。原创程序代码采用 [GNU GPL 第 3 版](LICENSE)（`GPL-3.0-only`），包括游戏逻辑、界面代码、构建工具和自动化测试。完整声明见 [CODE-NOTICE.txt](CODE-NOTICE.txt)。分发程序时请保留声明和许可，按 GPL 的要求提供对应源码和构建方法。若分发离线文件，请同时提供本版本的声明、许可和对应源码。

代码许可不授予美术、音乐、音效、配音及教育内容的单独使用或再分发权。题目生成、判定和复习调度等程序代码按 GPL 发布。题干、阅读材料、词表和配音素材保留各自权利。语音制作信息见 [Voice Notice](source/licenses/Voice-Notice.txt)。第三方依赖和字体依各自许可使用，详见 [NOTICE.txt](docs/NOTICE.txt)。
