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
  return `${(ms / 1000).toFixed(2)}s`;
}
