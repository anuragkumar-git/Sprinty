import Dexie from "dexie";

export const db = new Dexie("SprintyDatabase");

// Version 2 removes the unused collections table. Existing subjects, topics,
// questions and performance history remain in IndexedDB.
db.version(1).stores({
  subjects: "id, name, builtIn, enabled",
  topics: "id, subjectId, name, enabled",
  collections: "id, subjectId, topicId, name, enabled",
  questions: "id, subjectId, topicId, collectionId, type, difficulty, enabled",
  attempts: "id, subjectId, topicId, sessionId, timestamp, correct",
  sessions: "id, subjectId, topicId, startedAt, completedAt"
});
db.version(2).stores({
  subjects: "id, name, builtIn, enabled",
  topics: "id, subjectId, name, enabled",
  collections: null,
  questions: "id, subjectId, topicId, type, difficulty, enabled",
  attempts: "id, subjectId, topicId, sessionId, timestamp, correct",
  sessions: "id, subjectId, topicId, startedAt, completedAt"
}).upgrade(async (tx) => {
  await tx.table("questions").toCollection().modify((question) => {
    delete question.collectionId;
  });
});

export async function seedIfEmpty(seed) {
  await db.transaction("rw", db.subjects, db.topics, db.questions, async () => {
    // Check inside the transaction so concurrent initialization
    // calls cannot both decide that the database is empty.
    const count = await db.subjects.count();
    if (count > 0) return;
    await db.subjects.bulkAdd(seed.subjects);
    await db.topics.bulkAdd(seed.topics);
    await db.questions.bulkAdd(seed.questions.map(({ collectionId, ...question }) => question));
  });
}
