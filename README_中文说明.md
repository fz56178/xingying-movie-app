# 星影聚合 2.0（Android）

这是一个多目录影视发现与合法观看入口聚合器。无需购买会员、服务器或付费 API。

## 目录接入
- **TVmaze**：无需 API Key，提供电视剧目录与简介。
- **Jikan / MyAnimeList**：无需 API Key，提供动漫目录、海报、简介和评分。
- **Internet Archive**：开放视频目录；只有授权标记和视频文件核验通过才尝试内嵌播放。
- **TMDB**：可选。用户可自行申请 API Read Access Token 并在 App 设置中保存在本机，用于补充电影/电视剧中文元数据、海报与详情。无需购买 API。

## 聚合观看
影视详情页提供 JustWatch 搜索入口，帮助用户查找所在地可用的正版流媒体服务；同时保留原始资料来源。资料目录不等于播放版权，普通影视资料不会被伪装成可播放视频。

## 功能
- 综合、电影、电视剧、动漫、综艺、纪录片、开放资源分类
- 多目录并行搜索、中文关键词检索
- 影片详情、海报、简介、评分
- 正版平台搜索入口、来源页跳转
- 本地收藏、观看记录
- 可选 TMDB Token 本地配置
- Android APK（WebView）

## 说明
本项目不集成未经授权的盗版视频源，不绕过会员、DRM 或访问控制。免费开放视频的数量和可播放性受来源站内容、授权和网络情况限制。TVmaze/Jikan/TMDB/JustWatch/Internet Archive 均受各自服务条款约束。

## 构建
GitHub Actions -> Build Android APK -> 下载 Xingying-Movie-APK artifact。
