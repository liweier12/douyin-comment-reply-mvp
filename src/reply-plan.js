const config = require('./config');
const { readJson, exists } = require('./utils/fs');

function loadReplyPlan(planPath = config.replyPlanPath) {
  if (!exists(planPath)) {
    throw new Error(`Reply plan not found: ${planPath}. Copy auto-reply-plan.example.json first.`);
  }

  const plan = readJson(planPath);
  if (!Array.isArray(plan)) {
    throw new Error('Reply plan must be a JSON array.');
  }

  return plan.map((item, index) => validateReplyPlanItem(item, index));
}

function validateReplyPlanItem(item, index) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    throw new Error(`Reply plan item #${index + 1} must be an object.`);
  }

  const commentId = stringOrEmpty(item.commentId);
  const author = stringOrEmpty(item.author);
  const matchText = stringOrEmpty(item.matchText);
  const createdAtText = stringOrEmpty(item.createdAtText);
  const replyText = stringOrEmpty(item.replyText);

  if (!commentId && !matchText) {
    throw new Error(`Reply plan item #${index + 1} needs commentId or matchText.`);
  }

  if (!replyText) {
    throw new Error(`Reply plan item #${index + 1} needs replyText.`);
  }

  return {
    commentId,
    author,
    matchText,
    createdAtText,
    replyText
  };
}

function stringOrEmpty(value) {
  return typeof value === 'string' ? value.trim() : '';
}

module.exports = {
  loadReplyPlan
};
