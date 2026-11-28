# 星程计划网站

公开网站：<https://xingcheng-plan.github.io/>

这是星程计划的公开展示站点。内部资料仍保存在私有仓库 `xingcheng-plan/xingcheng-plan`，不会自动同步到这里。

## 本地预览

需要 Node.js 24 或更新版本。

```sh
npm ci
npm run dev
```

打开终端输出的本地网址。发布前运行：

```sh
npm run build:verify
npm run test:e2e
```

## 更新内容

- 活动文章放在 `src/content/events/`，每篇 Markdown 的顶部填写标题、日期、摘要和封面。新增文章会自动出现在“活动记录”中。
- 活动记录保留官网 `/latestnews` 的标题/日期列表形式，外层与其他栏目统一使用校园横幅、侧栏、面包屑和内容边距；手机端栏目移到上方。列表样式在 `src/styles/eagle-listing.css`，标题链接进入原有活动详情，“现场录像”进入独立录像页。当前仅一条记录，无需分页；新增文章会自动按日期倒序排列。
- 新闻详情统一使用 `src/layouts/NewsArticleLayout.astro` 和 `src/styles/eagle-article.css`，对照官网 `/news/post/20261030` 的连续正文：浅灰底、居中标题、两字缩进段落、居中图片和黑色小标题。见面会日程以普通表格呈现，照片和录像纵向嵌入文章；仅见面会条目加载该活动的日程和录像，后续新文章不会附带无关的见面会资料。摘要保留用于列表、搜索和分享描述。
- 第二期见面会的日程和视频条目在 `src/data/meeting.mjs`。日程依据原始时刻表 PDF 整理，修改时请核对来源。
- 学习路线六阶段在 `src/data/roadmap.mjs`，整理自原资料的 Stage 0–30，各阶段拥有 `/learn/01/` 至 `/learn/06/` 的独立页面。
- 学习路线内部通过 `src/lib/learning-navigation.ts` 渐进增强：侧栏切换仅替换右侧内容、同步地址和选中状态，并保留滚动位置；支持前进/后退、键盘焦点和读屏提示。正文里的阶段/相邻阶段链接将新内容标题带到可见区域。独立 HTML 与普通链接继续保留；请求失败时回退到正常页面导航，其他栏目仍按原方式打开。
- 图片放在 `public/images/`。上传前压缩，并填写准确的替代文字。
- 首页轮播依次展示见面会大合照、暑期集训、技术公益项目汇报与最佳技术奖。见面会导师照片用于活动详情；技术公益与团队生活照片分别位于独立的“项目实践”和“团队生活”页面。照片数据在 `src/data/site-content.mjs`，原图归档于主项目 `assets/photos/` 的同名分类目录。
- 两段长录像在 `public/stream/`，为 720p H.264/AAC HLS 文件。播放器点击后才开始加载长录像。

不要将原始 4K 视频、DJI `.LRF` 文件、录取名单、个人作业或内部服务器资料加入此公开仓库。

## 布局与品牌

- 以 `https://eagle.zju.edu.cn/` 的 HTML、原始 CSS、Bootstrap 轮播和浏览器计算样式为依据，测量日期为 2026-11-27。共同样式集中在 `src/styles/eagle-shell.css`，共享结构在 `src/layouts/BaseLayout.astro`。
- `public/eagle/` 保留官网完整中英文字标、白色字标、搜索/菜单图标、校园轮廓、实验室公众号二维码，以及原版 Bootstrap 轮播 CSS 和运行脚本。来源见该目录的 `sources.json`；轮播 CSS 保留原始许可说明。原鹰形 Logo 仍用于站点图标。
- 页头按官网保留品牌区、搜索框、八等分蓝色导航及下拉菜单。导航配置统一在 `src/data/navigation.mjs`；所有站内主导航和下拉项均指向独立页面，实验室主页直达官网。搜索仅筛选本站活动标题和摘要。
- 学习路线、关于星程、实践、团队、成员资料、活动列表及录像页共用 `src/layouts/ColumnLayout.astro`，统一采用官网 `/laboratory-introduction` 的校园横幅、30/70 双栏、105px 侧栏标题、65px 栏目行、面包屑及正文边距。框架样式只在 `eagle-listing.css` 定义一套，列表/正文变体仅影响内容排版。正文与活动标题为 20px/30px，日期及记录数为 16px。源站校园横幅保存在 `public/eagle/campus-banner.jpg`，出处见 `sources.json`。
- 首页采用官网的 30:11 满幅照片、底部半透明标题、细横条指示器及左右箭头；四张星程照片分别调整取景。自动轮播间隔 5 秒，滑动过渡 0.6 秒，沿用官网原版 Bootstrap 实现。首页内容采用官网的新闻列表排版，保留星程自己的活动、学习路线和团队生活。
- 轮播获得键盘焦点、手动切换或触摸操作后暂停，离开焦点不自动恢复；键盘进入时可见暂停/开始控制。鼠标悬停临时暂停，减少动态效果设置下关闭自动播放。手动切换提供读屏状态提示。
- 沿用官网 1024px / 768px 断点、手机端 76px 蓝色页头和全屏菜单。菜单支持子栏目展开、Escape 关闭、焦点回归及背景不可交互。详情页复用官网的浅灰底、居中标题及正文行距。
- 官网共用部件的坐标、尺寸、字体、内边距及交互规则在 1440、1920、1024、390 宽度下对照；验收说明见 `design-qa.md`。测试固定已测量的源站值，后续调整需重新核对，避免只凭目测。

## 发布

推送到 `main` 后，GitHub Actions 构建并发布 GitHub Pages。网站仓库必须保持公开，Pages 来源设置为 **GitHub Actions**。由于视频占用较大，新增媒体前先确认构建产物仍低于 GitHub Pages 的 1 GB 上限。

## 页面入口

| 栏目 | 独立地址 |
| --- | --- |
| 关于星程 / 项目介绍 | `/about/` |
| 学习理念 | `/about/approach/` |
| 学习路线概览 | `/learn/` |
| 六个学习阶段 | `/learn/01/` 至 `/learn/06/` |
| 活动记录 | `/events/` |
| 现场录像 | `/events/recordings/` |
| 项目实践 | `/practice/` |
| 团队生活 | `/team/` |
| 成员资料入口 | `/members/` |

旧 `/about/#practice`、`/about/#team` 与 `/learn/#phase-XX` 链接会跳转到对应独立页面。成员资料入口为公开说明页，内部 GitHub 资料继续要求已有权限。
