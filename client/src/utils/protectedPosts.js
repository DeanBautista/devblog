export const PROTECTED_POST_IDS = new Set([30034, 30035, 60034]);

export function isProtectedPostId(value) {
    const postId = Number.parseInt(value, 10);
    return Number.isInteger(postId) && PROTECTED_POST_IDS.has(postId);
}
