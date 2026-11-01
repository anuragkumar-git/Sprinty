export function validateAnswer(question, raw) {
  const value = String(raw ?? "").trim();
  if (!value) return false;

  if (question.type === "mcq") {
    return value === String(question.answer?.value ?? question.answer);
  }

  const answer = question.answer ?? {};
  if (answer.type === "numeric" || question.type === "numeric") {
    const expected = Number(answer.value ?? answer);
    const actual = Number(value.replace(/,/g, ""));
    if (!Number.isFinite(actual) || !Number.isFinite(expected)) return false;
    const tolerance = Number(answer.tolerance ?? 0.000001);
    return Math.abs(actual - expected) <= tolerance;
  }

  const accepted = [answer.value ?? answer, ...(answer.acceptedAnswers ?? question.acceptedAnswers ?? [])]
    .map((item) => String(item).trim().toLocaleLowerCase());
  return accepted.includes(value.toLocaleLowerCase());
}
