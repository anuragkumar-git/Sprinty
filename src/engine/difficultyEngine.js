
function median(values) {
  if (!values.length) return null;

  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function quantile(values, percentile) {
  if (!values.length) return null;

  const sorted = [...values].sort((a, b) => a - b);
  const position = (sorted.length - 1) * percentile;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);

  if (lower === upper) return sorted[lower];

  return (
    sorted[lower] +
    (sorted[upper] - sorted[lower]) * (position - lower)
  );
}

function validTimedAttempts(attempts) {
  return attempts.filter(
    (attempt) =>
      Number.isFinite(attempt.timeMs) && attempt.timeMs > 0,
  );
}

function getExpectedTime(target, history) {
  const questionTimes = history
    .filter(
      (attempt) =>
        attempt.questionId === target.questionId &&
        Number.isFinite(attempt.timeMs) &&
        attempt.timeMs > 0,
    )
    .map((attempt) => attempt.timeMs);

  if (questionTimes.length >= 3) {
    return median(questionTimes);
  }

  const topicTypeTimes = history
    .filter(
      (attempt) =>
        attempt.topicId === target.topicId &&
        attempt.questionType === target.questionType &&
        Number.isFinite(attempt.timeMs) &&
        attempt.timeMs > 0,
    )
    .map((attempt) => attempt.timeMs);

  if (topicTypeTimes.length >= 5) {
    return median(topicTypeTimes);
  }

  return null;
}

function getSpeedThresholds(target, history) {
  const matchingRatios = history
    .filter(
      (attempt) =>
        attempt.topicId === target.topicId &&
        attempt.questionType === target.questionType &&
        Number.isFinite(attempt.timeRatio) &&
        attempt.timeRatio > 0,
    )
    .map((attempt) => attempt.timeRatio);

  // Fall back to the user's overall history if this topic/type
  // does not yet have enough normalized timing observations.
  const ratios =
    matchingRatios.length >= 5
      ? matchingRatios
      : history
          .filter(
            (attempt) =>
              Number.isFinite(attempt.timeRatio) &&
              attempt.timeRatio > 0,
          )
          .map((attempt) => attempt.timeRatio);

  if (ratios.length < 5) return null;

  return {
    fast: quantile(ratios, 0.25),
    slow: quantile(ratios, 0.75),
  };
}

function getDifficultyScore(correct, speed) {
  if (correct && speed === "fast") return -1;
  if (correct && speed === "normal") return 0;
  if (correct && speed === "slow") return 0.5;

  if (!correct && speed === "fast") return 1;
  if (!correct && speed === "normal") return 1.5;
  if (!correct && speed === "slow") return 2;

  return null;
}

function getTargetDifficulty(averageScore) {
  if (averageScore < -0.3) return "easy";
  if (averageScore <= 0.7) return "medium";
  return "hard";
}

export function evaluateSprintDifficulty({
  historicalAttempts,
  currentAttempts,
  questions,
}) {
  const history = validTimedAttempts(historicalAttempts);

  const evaluatedAttempts = currentAttempts.map((attempt) => {
    const expectedTimeMs = getExpectedTime(attempt, history);

    if (!expectedTimeMs) {
      return {
        ...attempt,
        expectedTimeMs: null,
        timeRatio: null,
        speedClass: null,
        difficultyScore: null,
      };
    }

    const timeRatio = attempt.timeMs / expectedTimeMs;
    const thresholds = getSpeedThresholds(attempt, history);

    if (!thresholds) {
      return {
        ...attempt,
        expectedTimeMs,
        timeRatio,
        speedClass: null,
        difficultyScore: null,
      };
    }

    let speedClass = "normal";

    // Equal percentile boundaries mean the historical data has
    // no useful spread yet. Treat the attempt as normal.
    if (thresholds.fast < thresholds.slow) {
      if (timeRatio < thresholds.fast) {
        speedClass = "fast";
      } else if (timeRatio > thresholds.slow) {
        speedClass = "slow";
      }
    }

    return {
      ...attempt,
      expectedTimeMs,
      timeRatio,
      speedClass,
      difficultyScore: getDifficultyScore(
        attempt.correct,
        speedClass,
      ),
    };
  });

  const questionUpdates = [];

  for (const question of questions) {
    if (question.difficultyMode !== "auto") continue;

    // A question must have at least one scored attempt in this
    // sprint before this sprint can count as confirmation.
    const scoredThisSprint = evaluatedAttempts.some(
      (attempt) =>
        attempt.questionId === question.id &&
        Number.isFinite(attempt.difficultyScore),
    );

    if (!scoredThisSprint) continue;

    const questionHistory = [
      ...history.filter(
        (attempt) =>
          attempt.questionId === question.id &&
          Number.isFinite(attempt.difficultyScore),
      ),
      ...evaluatedAttempts.filter(
        (attempt) =>
          attempt.questionId === question.id &&
          Number.isFinite(attempt.difficultyScore),
      ),
    ]
      .sort((a, b) => a.timestamp - b.timestamp)
      .slice(-10);

    // Require enough scored evidence before making a decision.
    if (questionHistory.length < 5) continue;

    const averageScore =
      questionHistory.reduce(
        (sum, attempt) => sum + attempt.difficultyScore,
        0,
      ) / questionHistory.length;

    const targetDifficulty = getTargetDifficulty(averageScore);
    const currentDifficulty = question.difficulty || "easy";

    if (targetDifficulty === currentDifficulty) {
      questionUpdates.push({
        id: question.id,
        pendingDifficulty: null,
        pendingDifficultyCount: 0,
      });
      continue;
    }

    const samePendingTarget =
      question.pendingDifficulty === targetDifficulty;

    const pendingDifficultyCount = samePendingTarget
      ? (question.pendingDifficultyCount || 0) + 1
      : 1;

    // Require the same proposed level in two separate completed
    // sprints before changing the question's actual difficulty.
    if (pendingDifficultyCount >= 2) {
      questionUpdates.push({
        id: question.id,
        difficulty: targetDifficulty,
        pendingDifficulty: null,
        pendingDifficultyCount: 0,
        updatedAt: Date.now(),
      });
    } else {
      questionUpdates.push({
        id: question.id,
        pendingDifficulty: targetDifficulty,
        pendingDifficultyCount,
      });
    }
  }

  return { evaluatedAttempts, questionUpdates };
}
