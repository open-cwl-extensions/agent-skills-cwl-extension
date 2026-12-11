export function countWords({ text }) {
  return { count: text.trim() ? text.trim().split(/\s+/).length : 0 };
}

export function uppercase({ text }) {
  return { result: text.toUpperCase() };
}
