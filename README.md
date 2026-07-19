# Douyin Comment Reply MVP

Windows 本地运行的抖音评论半自动回复工具。它可以保存登录状态、导出未回复评论、预览或确认发送手工回复计划，并以只读方式监控最新作品评论。

真实发送默认关闭，必须显式执行 `npm run send -- --confirm` 才会尝试点击发送。

## 安装

```powershell
cd D:\进行中项目\codex\videocut\douyin-comment-reply-mvp
npm install
npx playwright install chromium
```

## 1. 首次登录

```powershell
npm run login
```

脚本会打开抖音创作者中心。请手动完成扫码、验证码、风控确认。确认已登录后回到终端按 Enter，登录状态会保存到 `browser-state/storage-state.json`。

## 2. 导出未回复评论

```powershell
npm run export -- --keyword "视频标题关键词"
```

可选参数：

```powershell
npm run export -- --keyword "关键词" --max-comments 80
```

输出文件：

```text
comments-output/unreplied-comments.json
```

## 3. 手动创建回复计划

复制示例文件：

```powershell
Copy-Item comments-output/auto-reply-plan.example.json comments-output/auto-reply-plan.json
```

然后手动填写 `replyText`。

回复计划格式：

```json
[
  {
    "commentId": "comment-1",
    "matchText": "评论内容片段",
    "replyText": "你手动写好的回复"
  }
]
```

## 4. Dry-run 预览

```powershell
npm run dry-run
```

只会打印将要回复的评论和回复内容，不会点击页面。

## 5. 真实发送

```powershell
npm run send -- --confirm
```

没有 `--confirm` 时，发送脚本会直接拒绝执行。单次最多发送 10 条；真实发送时，每条回复之间会随机等待，默认 30-90 秒。

## 6. 发布引导评论

这是独立的真实发布入口。先在 `comments-output/creator-comment-plan.json` 中准备内容：

```json
{
  "videoTitle": "视频标题或足够明确的标题片段",
  "commentText": "确认过的引导评论"
}
```

预检查（不会发布）：

```powershell
npm run publish-guide
```

确认发布：

```powershell
npm run publish-guide -- --confirm
```

没有 `--confirm` 时命令会拒绝执行。发布前应人工检查文案与目标作品；该入口不属于监控流程，不会被监控任务自动调用。

## 7. 监控最新作品评论

手动检查一次：

```powershell
npm run monitor-latest
```

首次运行会把最新作品当前已有评论保存为基线，不会把旧评论误报为新增。后续运行只报告新出现的评论；如果最新发布作品发生变化，会为新作品重新建立基线。每轮默认最多扫描 50 条评论。

监控是只读操作，不会回复、点赞、删除或发布内容。运行状态写入：

```text
comments-output/latest-monitor-state.json
comments-output/latest-monitor-report.json
comments-output/latest-monitor-log.jsonl
```

本项目当前配套的 Codex 任务配置为每 30 分钟运行一次，但调度配置不存放在本仓库中。电脑和 Codex 运行环境需要可用，抖音登录状态也必须有效；登录过期、出现验证码或页面结构变化时，任务会报告错误并停止本轮检查。

当前评论指纹由作品标题、作者和评论文本生成。同一用户在同一作品下重复发送完全相同的文本时，可能被去重为同一条；在完善稳定评论 ID 前，不应把该监控用于“保证零漏报”的场景。

## 重要安全说明

- 本项目不接入 AI API。
- 回复内容由你手动生成 JSON。
- 默认 dry-run，不真实发送。
- 不做频繁刷新，不做高速操作。
- 登录状态和真实评论数据不会提交到 git。
- 监控日志包含评论者公开昵称和评论内容，应按需清理并避免外传。
- 抖音页面结构可能变化；如导出或发送失败，优先调整 `src/selectors.js`。

## 常用命令

```powershell
npm run login
npm run export -- --keyword "关键词"
npm run dry-run
npm run send
npm run send -- --confirm
npm run publish-guide
npm run publish-guide -- --confirm
npm run monitor-latest
npm run check
```

`npm run send` 不带 `--confirm` 是安全检查命令，会拒绝发送。
