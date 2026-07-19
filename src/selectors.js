const selectors = {
  videoSearchInput: [
    'input[placeholder*="搜索"]',
    'input[placeholder*="作品"]',
    'input[type="search"]'
  ],
  workPicker: [
    'text="选择作品"'
  ],
  workPickerPanel: [
    '.douyin-creator-interactive-sidesheet-body'
  ],
  videoTitleCandidates: [
    'text={keyword}',
    '[class*="title"]:has-text("{keyword}")',
    '[class*="card"]:has-text("{keyword}")'
  ],
  commentEntry: [
    'text=/评论|查看评论|互动管理/',
    'button:has-text("评论")',
    '[role="button"]:has-text("评论")'
  ],
  commentItems: [
    '.container-sXKyMs',
    '[class*="comment"]',
    '[data-e2e*="comment"]',
    '[class*="Comment"]'
  ],
  authorInComment: [
    '[class^="username-"]',
    '[class*="author"]',
    '[class*="nickname"]',
    '[class*="name"]'
  ],
  textInComment: [
    '[class^="comment-content-text-"]',
    '[class*="content"]',
    '[class*="text"]',
    '[class*="comment"]'
  ],
  timeInComment: [
    '[class^="time-"]',
    'time',
    '[class*="time"]',
    '[class*="date"]'
  ],
  repliedHints: [
    '已回复',
    '回复过',
    '作者回复'
  ],
  replyButton: [
    'button:has-text("回复")',
    '[role="button"]:has-text("回复")',
    'text="回复"'
  ],
  replyEditor: [
    '[contenteditable="true"][placeholder^="回复 "]',
    'textarea',
    '[contenteditable="true"]',
    'div[role="textbox"]'
  ],
  sendButton: [
    'button:has-text("发送")',
    'button:has-text("回复")',
    '[role="button"]:has-text("发送")',
    'text="发送"'
  ]
};

function withKeyword(selector, keyword) {
  return selector.replaceAll('{keyword}', keyword.replaceAll('"', '\\"'));
}

module.exports = {
  selectors,
  withKeyword
};
