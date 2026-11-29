export function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function buildQuestionQueue(questions, { count, order = "random", difficulty = "all" } = {}) {
  let pool = questions.filter((q) => q.enabled !== false);
  if (difficulty !== "all") pool = pool.filter((q) => q.difficulty === difficulty);
  if (order === "random") pool = shuffle(pool);
  if (Number.isInteger(count) && count > 0) pool = pool.slice(0, count);
  return pool;
}

export function formatTime(ms = 0) {
  const totalSeconds = Math.floor(ms / 1000);
  const remainingMs = ms % 1000;

  // Under 60 seconds: keep decimal precision (e.g., "3.20s")
  if (totalSeconds < 60) {
    return `${(ms / 1000).toFixed(2)}s`;
  }

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  // Include fractional seconds only if you want decimals above 60s; otherwise use Math.floor
  const seconds = totalSeconds % 60;

  const parts = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}min`);
  if (seconds > 0) parts.push(`${seconds}s`);

  return parts.join(" ");
}
