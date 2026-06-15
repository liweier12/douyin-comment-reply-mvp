# Douyin Comment Reply MVP

Windows 本地运行的抖音评论半自动回复工具。它只负责打开抖音创作者中心、保存登录状态、按视频标题关键词进入评论区、导出未回复评论、读取你手动准备的回复计划，并在默认 dry-run 模式下打印将要回复的内容。

真实发送默认关闭，必须显式执行 `npm run send -- --confirm` 才会尝试点击发送。

## 安装

```powershell
cd D:\aiproject\douyin-comment-reply-mvp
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

没有 `--confirm` 时，发送脚本会直接拒绝执行。真实发送时，每条回复之间会随机等待，默认 8-20 秒。

## 重要安全说明

- 本项目不接入 AI API。
- 回复内容由你手动生成 JSON。
- 默认 dry-run，不真实发送。
- 不做频繁刷新，不做高速操作。
- 登录状态和真实评论数据不会提交到 git。
- 抖音页面结构可能变化；如导出或发送失败，优先调整 `src/selectors.js`。

## 常用命令

```powershell
npm run login
npm run export -- --keyword "关键词"
npm run dry-run
npm run send
npm run send -- --confirm
npm run check
```

`npm run send` 不带 `--confirm` 是安全检查命令，会拒绝发送。
