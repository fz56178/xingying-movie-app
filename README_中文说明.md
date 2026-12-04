# 星影影视 1.0

这是一个面向 Android 手机的深色主题网页 App 原型，支持开放影视搜索、分类、详情与 MP4 在线播放尝试。

## 资源与版权说明
影视目录来自 Internet Archive。程序只初步筛选带有 public domain 或 Creative Commons 授权标记的条目，并在播放前再次检查。元数据可能由上传者填写，初筛不构成法律审核；请逐条打开来源页面核验授权、地域限制和商业使用条件。公开可访问不等于允许任意使用。本项目不抓取盗版站点，也不提供未经授权的付费内容。部分条目没有 MP4 或可能无法播放。

## Android 安装
部署到 HTTPS 网站后，用 Android Chrome 打开网址，菜单中选择“安装应用”或“添加到主屏幕”。本项目使用 GitHub Actions 自动部署到 GitHub Pages。

## GitHub Pages
仓库 Settings → Pages，确认 Build and deployment 的 Source 为 GitHub Actions。提交到 main 后会触发工作流；完成后网址为 https://fz56178.github.io/xingying-movie-app/ 。

## 文件
- index.html：页面结构
- styles.css：深色界面样式
- app.js：搜索、授权初筛与播放器
- manifest.webmanifest：安装信息
- sw.js：静态资源缓存
- .github/workflows/pages.yml：自动部署流程

## 后续
可继续增加人工审核目录、收藏、观看历史、字幕与清晰度选择，以及授权资源管理后台。