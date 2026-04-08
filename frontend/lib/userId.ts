/**
 * Generates and persists a stable user ID in localStorage.
 * Used as the `user_id` param for all backend endpoints.
 * No auth — just a device-persistent UUID.
 */

const KEY = "marketmind-uid";

function generateUUID(): string {
  return crypto.randomUUID();
}

export function getUserId(): string {
  if (typeof window === "undefined") return "ssr-placeholder";
  let uid = localStorage.getItem(KEY);
  if (!uid) {
    uid = generateUUID();
    localStorage.setItem(KEY, uid);
  }
  return uid;
}
