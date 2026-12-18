const PROTECTED_POST_IDS = [30034, 30035, 60034];

function isProtectedPostId(value) {
  const postId = Number.parseInt(value, 10);
  return Number.isInteger(postId) && PROTECTED_POST_IDS.includes(postId);
}

function getProtectedPostIdsSql() {
  return PROTECTED_POST_IDS.join(', ');
}

module.exports = {
  isProtectedPostId,
  getProtectedPostIdsSql,
};
