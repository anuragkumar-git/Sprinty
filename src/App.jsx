import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { db, seedIfEmpty } from "./storage/database";
import { seedData } from "./data/seed";
import { buildQuestionQueue, formatTime } from "./engine/sprintEngine";
import { validateAnswer } from "./engine/answerValidator";
import { evaluateSprintDifficulty } from "./engine/difficultyEngine";

const uid = () => crypto.randomUUID();
const stamp = () => Date.now();

function MathMarkdown({ content = "" }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeKatex]}
    >
      {String(content)}
    </ReactMarkdown>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <section className="modal panel">
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-button" onClick={onClose}>
            ×
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [view, setView] = useState("home");
  const [subjectId, setSubjectId] = useState("math");
  const [topicId, setTopicId] = useState("");
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState("");
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState("");
  const [filterTopic, setFilterTopic] = useState("all");

  const [setup, setSetup] = useState({
    count: 50,
    difficulty: "all",
    order: "random",
  });
  // User preferences
  const [preferences, setPreferences] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("sprinty-preferences") || "{}",
      );

      return {
        autoAdvance: saved.autoAdvance ?? true,
        autoAdvanceDelay: Math.min(
          5,
          Math.max(1, Number(saved.autoAdvanceDelay) || 3),
        ),
      };
    } catch {
      return {
        autoAdvance: false,
        autoAdvanceDelay: 3,
      };
    }
  });

  const [countdown, setCountdown] = useState(null);
  const autoAdvanceTimerRef = useRef(null);
  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [results, setResults] = useState([]);
  const [reviewFilter, setReviewFilter] = useState("all");
  const [startedAt, setStartedAt] = useState(0);
  const [questionStartedAt, setQuestionStartedAt] = useState(0);
  const inputRef = useRef(null);
  const questionPanelRef = useRef(null);
  const sprintSetupRef = useRef(null);
  const pageContentRef = useRef(null);
  const activeSessionIdRef = useRef(null);

  async function refresh() {
    const [s, t, q, a, se] = await Promise.all([
      db.subjects.toArray(),
      db.topics.toArray(),
      db.questions.toArray(),
      db.attempts.toArray(),
      db.sessions.toArray(),
    ]);
    setSubjects(s.sort((x, y) => x.name.localeCompare(y.name)));
    setTopics(t);
    setQuestions(q);
    setAttempts(a);
    setSessions(se);
  }

  useEffect(() => {
    (async () => {
      await seedIfEmpty(seedData);
      await refresh();
      setReady(true);
    })().catch((error) => {
      console.error(error);
      setNotice("Could not initialize local database: " + error.message);
    });
  }, []);

  // Save preferences locally
  useEffect(() => {
    localStorage.setItem("sprinty-preferences", JSON.stringify(preferences));
  }, [preferences]);

  useEffect(() => {
    if (notice) {
      const id = setTimeout(() => setNotice(""), 3500);
      return () => clearTimeout(id);
    }
  }, [notice]);

  useEffect(() => {
    requestAnimationFrame(() => {
      if (view === "sprint") {
        questionPanelRef.current?.scrollIntoView({
          block: "start",
          behavior: "smooth",
        });

        if (!feedback) {
          if (queue[index]?.type === "mcq") {
            questionPanelRef.current
              ?.querySelector(".option")
              ?.focus({ preventScroll: true });
          } else {
            inputRef.current?.focus({ preventScroll: true });
          }
        }

        return;
      }

      if (view === "subject") {
        sprintSetupRef.current?.scrollIntoView({
          block: "start",
          behavior: "smooth",
        });
        return;
      }

      if (view !== "home") {
        pageContentRef.current?.scrollIntoView({
          block: "start",
          behavior: "smooth",
        });
      } else {
        window.scrollTo({
          top: 0,
          left: 0,
          behavior: "smooth",
        });
      }
    });
  }, [view, subjectId, topicId, index, feedback]);

  const activeSubject = subjects.find((s) => s.id === subjectId);
  const subjectTopics = topics.filter((t) => t.subjectId === subjectId);
  const subjectQuestions = questions.filter((q) => q.subjectId === subjectId);
  const selectedTopic = subjectTopics.find((t) => t.id === topicId);
  const subjectAttempts = attempts.filter((a) => a.subjectId === subjectId);
  const accuracy = subjectAttempts.length
    ? Math.round(
        (subjectAttempts.filter((a) => a.correct).length /
          subjectAttempts.length) *
          100,
      )
    : 0;

  function openSubject(id) {
    setSubjectId(id);
    setTopicId("");
    setView("subject");
    setFilterTopic("all");
    setSearch("");
  }

  async function saveSubject(data) {
    const id = editing?.id || uid();
    const record = {
      ...editing,
      ...data,
      id,
      enabled: data.enabled ?? editing?.enabled ?? true,
      createdAt: editing?.createdAt || stamp(),
      updatedAt: stamp(),
    };
    await db.subjects.put(record);

    setModal("");
    setEditing(null);
    await refresh();
    setNotice("Subject saved.");
  }

  async function saveTopic(data) {
    const id = editing?.id || uid();
    const record = {
      ...editing,
      ...data,
      id,
      subjectId,
      enabled: data.enabled ?? editing?.enabled ?? true,
      createdAt: editing?.createdAt || stamp(),
      updatedAt: stamp(),
    };
    await db.topics.put(record);
    setModal("");
    setEditing(null);
    await refresh();
    setNotice("Topic saved.");
  }

  async function saveQuestion(data) {
    const id = editing?.id || uid();
    const record = {
      ...editing,
      ...data,
      id,
      subjectId,
      topicId: data.topicId || topicId || subjectTopics[0]?.id,
      enabled: data.enabled ?? editing?.enabled ?? true,
      createdAt: editing?.createdAt || stamp(),
      updatedAt: stamp(),
    };
    if (!record.topicId) {
      setNotice("Create a topic first.");
      return;
    }
    await db.questions.put(record);
    setModal("");
    setEditing(null);
    await refresh();
    setNotice("Question saved.");
  }

  async function deleteSubject(subject) {
    const relatedTopics = topics.filter((t) => t.subjectId === subject.id);
    const relatedQuestions = questions.filter(
      (q) => q.subjectId === subject.id,
    );
    if (
      !confirm(
        `Delete “${subject.name}” and its ${relatedTopics.length} topics and ${relatedQuestions.length} questions? Its attempts and sprint history will also be deleted.`,
      )
    )
      return;
    await db.transaction(
      "rw",
      db.subjects,
      db.topics,
      db.questions,
      db.attempts,
      db.sessions,
      async () => {
        await db.questions.where("subjectId").equals(subject.id).delete();
        await db.topics.where("subjectId").equals(subject.id).delete();
        await db.attempts.where("subjectId").equals(subject.id).delete();
        await db.sessions.where("subjectId").equals(subject.id).delete();
        await db.subjects.delete(subject.id);
      },
    );
    setView("home");
    await refresh();
    setNotice("Subject and its content deleted.");
  }

  async function deleteTopic(topic) {
    const count = await db.questions.where("topicId").equals(topic.id).count();
    if (
      !confirm(
        `Delete topic “${topic.name}” and its ${count} questions? Historical attempts are retained.`,
      )
    )
      return;
    await db.transaction("rw", db.topics, db.questions, async () => {
      await db.questions.where("topicId").equals(topic.id).delete();
      await db.topics.delete(topic.id);
    });
    if (topicId === topic.id) setTopicId("");
    await refresh();
    setNotice("Topic and its questions deleted.");
  }

  async function deleteRecord(store, id, label) {
    if (!confirm(`Delete this ${label}? Historical attempts will be retained.`))
      return;
    await db[store].delete(id);
    await refresh();
    setNotice(`${label} deleted.`);
  }

  async function toggleQuestion(q) {
    await db.questions.update(q.id, {
      enabled: q.enabled === false,
      updatedAt: stamp(),
    });
    await refresh();
  }

  function beginSprint() {
    let pool = subjectQuestions.filter((q) => q.enabled !== false);
    if (topicId) {
      pool = pool.filter((q) => q.topicId === topicId);
    }

    // Resolve Max / All available
    const sprintSetup = {
      ...setup,
      count: setup.count === "max" ? pool.length : Number(setup.count),
    };

    const selected = buildQuestionQueue(pool, sprintSetup);

    if (!selected.length) {
      setNotice("No enabled questions match this sprint configuration.");
      return;
    }
    activeSessionIdRef.current = uid();
    setQueue(selected);
    setIndex(0);
    setAnswer("");
    setFeedback(null);
    setResults([]);
    setStartedAt(performance.now());
    setQuestionStartedAt(performance.now());
    setView("sprint");
  }

  // Protect active sprints from accidental navigation
  function navigateTo(nextView) {
    if (view === "sprint" && nextView !== "sprint") {
      const shouldLeave = window.confirm(
        "You have an unfinished sprint.\n\n" +
          "If you leave now, this sprint will not be recorded as completed. " +
          "Answers already submitted will remain in your attempt history.\n\n" +
          "Do you want to leave anyway?",
      );

      if (!shouldLeave) return;
    }

    setView(nextView);
  }

  async function submitAnswer(raw = answer) {
    if (feedback || !queue[index] || !String(raw).trim()) return;
    const q = queue[index];
    const elapsed = performance.now() - questionStartedAt;
    const correct = validateAnswer(q, raw);
    const record = {
      id: uid(),
      subjectId,
      topicId: q.topicId,
      questionId: q.id,
      sessionId: activeSessionIdRef.current,
      questionSnapshot: q.question?.content || "",
      questionType: q.type,
      yourAnswer: String(raw).trim(),
      correctAnswer:
        q.type === "mcq"
          ? (q.options || []).find((o) => o.id === String(q.answer?.value))
              ?.content
          : String(q.answer?.value ?? q.answer),
      correct,
      timeMs: elapsed,
      timestamp: stamp(),
      explanation: q.explanation || "",
    };
    setResults((old) => [...old, record]);
    setFeedback(record);
    await db.attempts.add(record);
    await refresh();
  }

  async function advance() {
    if (index + 1 < queue.length) {
      setIndex((i) => i + 1);
      setAnswer("");
      setFeedback(null);
      setQuestionStartedAt(performance.now());
      return;
    }

    const completedAt = stamp();

    const finalResults =
      feedback && !results.some((r) => r.id === feedback.id)
        ? [...results, feedback]
        : results;

    setResults(finalResults);

    const correct = finalResults.filter((r) => r.correct).length;
    const sessionId = activeSessionIdRef.current || uid();

    const session = {
      id: sessionId,
      subjectId,
      topicId: topicId || null,
      startedAt: stamp() - (performance.now() - startedAt),
      completedAt,
      questionCount: queue.length,
      correctCount: correct,
      accuracy: Math.round((correct / queue.length) * 100),
      totalTimeMs: performance.now() - startedAt,
      averageTimeMs:
        finalResults.reduce((sum, r) => sum + r.timeMs, 0) /
        Math.max(1, finalResults.length),
    };

    // Read the database rather than relying on React state, which
    // may not yet reflect the most recently saved attempt.
    const [allAttempts, previousSessions, allQuestions] = await Promise.all([
      db.attempts.toArray(),
      db.sessions.toArray(),
      db.questions.toArray(),
    ]);

    // Only attempts linked to an already completed session are
    // eligible historical data. This excludes abandoned sprints.
    const completedSessionIds = new Set(
      previousSessions.map((item) => item.id),
    );

    const historicalAttempts = allAttempts.filter(
      (attempt) =>
        attempt.sessionId && completedSessionIds.has(attempt.sessionId),
    );

    const { evaluatedAttempts, questionUpdates } = evaluateSprintDifficulty({
      historicalAttempts,
      currentAttempts: finalResults,
      questions: allQuestions,
    });

    // Save the completed session, evaluated attempts, and any
    // automatic difficulty changes as one database transaction.
    await db.transaction(
      "rw",
      db.sessions,
      db.attempts,
      db.questions,
      async () => {
        await db.sessions.add(session);

        if (evaluatedAttempts.length) {
          await db.attempts.bulkPut(evaluatedAttempts);
        }

        for (const update of questionUpdates) {
          await db.questions.update(update.id, {
            ...update,
          });
        }
      },
    );

    activeSessionIdRef.current = null;

    setView("results");
    await refresh();
  }
  // Auto-advance countdown
  useEffect(() => {
    // Clear any previous timer
    if (autoAdvanceTimerRef.current) {
      clearInterval(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }

    // Only run after feedback is displayed
    if (view !== "sprint" || !feedback || !preferences.autoAdvance) {
      setCountdown(null);
      return;
    }

    let remaining = preferences.autoAdvanceDelay;

    setCountdown(remaining);

    autoAdvanceTimerRef.current = setInterval(() => {
      remaining -= 1;

      setCountdown(remaining);

      if (remaining <= 0) {
        clearInterval(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;

        setCountdown(null);
        advance();
      }
    }, 1000);

    return () => {
      if (autoAdvanceTimerRef.current) {
        clearInterval(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
    };
  }, [
    view,
    index,
    feedback,
    preferences.autoAdvance,
    preferences.autoAdvanceDelay,
  ]);

  async function exportBackup() {
    const data = {};
    for (const name of [
      "subjects",
      "topics",
      "questions",
      "attempts",
      "sessions",
    ])
      data[name] = await db[name].toArray();
    const blob = new Blob(
      [
        JSON.stringify(
          {
            app: "Sprinty",
            schemaVersion: 2,
            exportedAt: new Date().toISOString(),
            data,
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sprinty-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importBackup(file) {
    try {
      const parsed = JSON.parse(await file.text());
      const names = ["subjects", "topics", "questions", "attempts", "sessions"];
      if (
        !parsed?.data ||
        names.some((name) => !Array.isArray(parsed.data[name]))
      )
        throw new Error("Backup structure is invalid.");
      if (
        !confirm(
          "Restore this backup? This replaces all current Sprinty data in this browser.",
        )
      )
        return;
      await db.transaction(
        "rw",
        names.map((n) => db[n]),
        async () => {
          for (const name of names) {
            await db[name].clear();
            await db[name].bulkAdd(parsed.data[name]);
          }
        },
      );
      await refresh();
      setView("home");
      setNotice("Backup restored.");
    } catch (error) {
      setNotice("Import failed: " + error.message);
    }
  }

  async function importCsv(file) {
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter(Boolean);
      if (lines.length < 2)
        throw new Error("CSV needs a header and at least one row.");
      const headers = lines[0].split(",").map((x) => x.trim());
      const rows = lines.slice(1).map((line) => {
        const cells = line.split(",");
        const row = Object.fromEntries(
          headers.map((h, i) => [h, (cells[i] || "").trim()]),
        );
        const topic = topics.find(
          (t) =>
            t.subjectId === subjectId &&
            (t.id === row.topicId ||
              t.name.toLowerCase() === (row.topicId || "").toLowerCase()),
        );
        if (!topic) throw new Error(`Unknown topic: ${row.topicId}`);
        return {
          id: uid(),
          subjectId,
          topicId: topic.id,
          type: ["mcq", "text", "numeric"].includes(row.type)
            ? row.type
            : "text",
          question: { format: "markdown", content: row.question },
          options: row.options
            ? row.options
                .split("|")
                .map((content, i) => ({ id: String(i), content }))
            : [],
          answer: {
            type: row.type === "numeric" ? "numeric" : row.type,
            value: row.answer,
          },
          explanation: row.explanation || "",
          difficulty: row.difficulty || "easy",
          enabled: true,
          createdAt: stamp(),
          updatedAt: stamp(),
        };
      });
      await db.questions.bulkAdd(rows);
      await refresh();
      setNotice(`${rows.length} questions imported.`);
    } catch (error) {
      setNotice("CSV import failed: " + error.message);
    }
  }

  if (!ready)
    return (
      <main className="app-shell">
        <div className="panel loading">Loading Sprinty…</div>
      </main>
    );

  const current = queue[index];
  const filteredResults = results.filter((r) => {
    if (reviewFilter === "correct") return r.correct;
    if (reviewFilter === "incorrect") return !r.correct;
    return true;
  });
  const visibleQuestions = subjectQuestions.filter(
    (q) =>
      (filterTopic === "all" || q.topicId === filterTopic) &&
      `${q.question?.content} ${q.explanation}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );

  const availableQuestions = subjectQuestions.filter(
    (q) => q.enabled !== false && (!topicId || q.topicId === topicId),
  );

  return (
    <main className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => navigateTo("home")}>
          <span className="brand-mark">S</span>
          <span>
            Sprinty<small>Practice smarter</small>
          </span>
        </button>
        <nav>
          <button onClick={() => navigateTo("home")}>Subjects</button>
          <button onClick={() => navigateTo("manager")}>
            Question Manager
          </button>
          <button onClick={() => navigateTo("analytics")}>History</button>
          <button onClick={() => navigateTo("backup")}>Data & Backup</button>
          <button onClick={() => navigateTo("settings")}>Settings</button>
        </nav>
      </header>
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}

      {view === "home" && (
        <section className="page">
          <p className="eyebrow">DAILY PRACTICE</p>
          <h1>Choose your sprint.</h1>
          <p className="muted">
            Build recall, improve speed, and track progress across subjects.
          </p>
          <div className="subject-grid">
            {subjects
              .filter((s) => s.enabled !== false)
              .map((s) => (
                <button
                  className="subject-card panel"
                  key={s.id}
                  onClick={() => openSubject(s.id)}
                >
                  <span className="subject-icon">{renderSubjectIcon(s)}</span>
                  <span className="subject-name">{s.name}</span>
                  <span className="muted">
                    {s.description || "Your custom practice subject."}
                  </span>
                  <span className="card-foot">
                    {topics.filter((t) => t.subjectId === s.id).length} topics{" "}
                    <span>Open →</span>
                  </span>
                </button>
              ))}
            <button
              className="subject-card add-card panel"
              onClick={() => {
                setEditing(null);
                setModal("subject");
              }}
            >
              <span className="subject-icon">＋</span>
              <span className="subject-name">Create subject</span>
              <span className="muted">
                Add a new subject and build your own question bank.
              </span>
            </button>
          </div>
        </section>
      )}

      {view === "subject" && (
        <section className="page">
          <button className="back-link" onClick={() => setView("home")}>
            ← All subjects
          </button>
          <div className="page-heading">
            <div>
              <p className="eyebrow">SUBJECT</p>
              <h1>{activeSubject?.name}</h1>
              <p className="muted">{activeSubject?.description}</p>
            </div>
            <div className="management-actions">
              <button
                className="secondary"
                onClick={() => {
                  setEditing(activeSubject);
                  setModal("subject");
                }}
              >
                Edit subject
              </button>
              <button
                className="danger-button"
                onClick={() => deleteSubject(activeSubject)}
              >
                Delete subject
              </button>
            </div>
          </div>
          <div className="topic-grid">
            <button
              className={`topic-card ${!topicId ? "selected" : ""}`}
              onClick={() => setTopicId("")}
            >
              <b>All topics</b>
              <span>
                {subjectQuestions.filter((q) => q.enabled !== false).length}{" "}
                questions
              </span>
            </button>
            {subjectTopics.map((t) => (
              <div
                key={t.id}
                className={`topic-card topic-card-wrap ${topicId === t.id ? "selected" : ""}`}
              >
                <button
                  className="topic-select"
                  onClick={() => setTopicId(t.id)}
                >
                  <b>{t.name}</b>
                  <span>
                    {
                      subjectQuestions.filter(
                        (q) => q.topicId === t.id && q.enabled !== false,
                      ).length
                    }{" "}
                    questions
                  </span>
                </button>
                <div className="topic-actions">
                  <button
                    onClick={() => {
                      setEditing(t);
                      setModal("topic");
                    }}
                  >
                    Edit
                  </button>
                  <button
                    className="danger-text"
                    onClick={() => deleteTopic(t)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
            <button
              className="topic-card add-topic"
              onClick={() => {
                setEditing(null);
                setModal("topic");
              }}
            >
              ＋ Add topic
            </button>
          </div>
          {availableQuestions.length > 0 && (
            <section className="panel setup-panel">
              <div className="section-head">
                <div>
                  <h2>Start a sprint</h2>
                  <p className="muted">
                    Configure a practice round for{" "}
                    <strong>
                      {topicId ? selectedTopic?.name : "all topics"}
                    </strong>
                    .
                  </p>
                </div>
                <span className="count-pill">
                  {
                    subjectQuestions.filter(
                      (q) =>
                        q.enabled !== false &&
                        (!topicId || q.topicId === topicId),
                    ).length
                  }{" "}
                  available
                </span>
              </div>
              <div className="form-grid">
                <label>
                  Question count
                  <select
                    value={setup.count}
                    onChange={(e) =>
                      setSetup({
                        ...setup,
                        count:
                          e.target.value === "max"
                            ? "max"
                            : Number(e.target.value),
                      })
                    }
                  >
                    {[5, 10, 15, 20, 30, 50, 100].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                    <option value="max">Max / All available</option>
                  </select>
                </label>
                <label>
                  Difficulty
                  <select
                    value={setup.difficulty}
                    onChange={(e) =>
                      setSetup({ ...setup, difficulty: e.target.value })
                    }
                  >
                    <option value="all">All levels</option>
                    <option>easy</option>
                    <option>medium</option>
                    <option>hard</option>
                  </select>
                </label>
                <label>
                  Question order
                  <select
                    value={setup.order}
                    onChange={(e) =>
                      setSetup({ ...setup, order: e.target.value })
                    }
                  >
                    <option value="random">Random</option>
                    <option value="sequential">Sequential</option>
                  </select>
                </label>
              </div>
              <button className="primary" onClick={beginSprint}>
                Start sprint →
              </button>
            </section>
          )}
          <div className="section-head manager-head">
            <div>
              <h2>Question bank</h2>
              <p className="muted">
                Manage and preview questions in this subject.
              </p>
            </div>
            {subjectTopics.length > 0 && (
              <button
                className="primary"
                onClick={() => {
                  setEditing(null);
                  setModal("question");
                }}
              >
                ＋ Add question
              </button>
            )}
          </div>
          <QuestionList
            questions={subjectQuestions.filter(
              (q) => !topicId || q.topicId === topicId,
            )}
            topics={topics}
            onEdit={(q) => {
              setEditing(q);
              setModal("question");
            }}
            onDelete={(q) => deleteRecord("questions", q.id, "question")}
            onToggle={toggleQuestion}
          />
        </section>
      )}

      {view === "manager" && (
        <section className="page">
          <p className="eyebrow">CONTENT MANAGEMENT</p>
          <h1>Question Manager</h1>
          <p className="muted">
            Search, filter, edit, duplicate, enable or delete questions.
          </p>
          <div className="toolbar">
            <input
              placeholder="Search questions…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setFilterTopic("all");
              }}
            >
              {subjects.map((s) => (
                <option value={s.id} key={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              value={filterTopic}
              onChange={(e) => setFilterTopic(e.target.value)}
            >
              <option value="all">All topics</option>
              {topics
                .filter((t) => t.subjectId === subjectId)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
            </select>
            <button
              className="primary"
              onClick={() => {
                setTopicId(filterTopic === "all" ? "" : filterTopic);
                setEditing(null);
                setModal("question");
              }}
            >
              ＋ Add
            </button>
          </div>
          <QuestionList
            questions={visibleQuestions}
            topics={topics}
            onEdit={(q) => {
              setSubjectId(q.subjectId);
              setTopicId(q.topicId);
              setEditing(q);
              setModal("question");
            }}
            onDelete={(q) => deleteRecord("questions", q.id, "question")}
            onToggle={toggleQuestion}
          />
        </section>
      )}

      {view === "sprint" && current && (
        <section className="page sprint-page">
          <button className="back-link" onClick={() => navigateTo("subject")}>
            ← Exit sprint
          </button>
          <div className="sprint-meta">
            <span>
              QUESTION {index + 1} OF {queue.length}
            </span>
            <span>{Math.round((index / queue.length) * 100)}% COMPLETE</span>
          </div>
          <div className="progress">
            <span style={{ width: `${(index / queue.length) * 100}%` }} />
          </div>
          <article ref={questionPanelRef} className="panel question-panel">
            <p className="eyebrow">
              {topics.find((t) => t.id === current.topicId)?.name ||
                activeSubject?.name}{" "}
              · {(current.difficulty || "easy").toUpperCase()}
            </p>
            <div className="question-content">
              <MathMarkdown content={current.question?.content || ""} />
            </div>
            {current.type === "mcq" ? (
              <div className="options">
                {(current.options || []).map((option, optionIndex) => (
                  <button
                    key={option.id}
                    disabled={!!feedback}
                    className={`option ${answer === option.id ? "chosen" : ""} ${feedback && option.id === String(current.answer?.value) ? "right" : ""}`}
                    onClick={() => setAnswer(option.id)}
                  >
                    <span>{String.fromCharCode(65 + optionIndex)}</span>
                    <MathMarkdown content={option.content} />
                  </button>
                ))}
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitAnswer();
                }}
                className="answer-form"
              >
                <input
                  type={current.type === "numeric" ? "number" : "text"}
                  step={current.type === "numeric" ? "any" : undefined} // Allows decimals/negatives if needed
                  ref={inputRef}
                  value={answer}
                  disabled={!!feedback}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder={
                    current.type === "numeric"
                      ? "Enter a number"
                      : "Type your answer"
                  }
                  autoComplete="off"
                />
                <button
                  className="primary"
                  disabled={!answer.trim() || !!feedback}
                >
                  Check answer
                </button>
              </form>
            )}
            {current.type === "mcq" && !feedback && (
              <button
                className="primary check-mcq"
                disabled={!answer}
                onClick={() => submitAnswer(answer)}
              >
                Check answer
              </button>
            )}
            {feedback && (
              <>
                <button
                  className="primary next-question-button"
                  onClick={advance}
                >
                  <span>
                    {index + 1 === queue.length
                      ? "Finish sprint"
                      : "Next question →"}
                  </span>

                  {preferences.autoAdvance && countdown !== null && (
                    <span className="countdown-badge">{countdown}s</span>
                  )}
                </button>
                <div
                  className={`feedback ${feedback.correct ? "correct" : "incorrect"}`}
                >
                  <b>{feedback.correct ? "Correct" : "Incorrect"}</b>
                  <div className="feedback-answer">
                    <span>Your answer:</span>
                    <MathMarkdown
                      content={answerAsMarkdown(
                        current.type === "mcq"
                          ? (current.options || []).find(
                              (o) => o.id === feedback.yourAnswer,
                            )?.content || ""
                          : feedback.yourAnswer,
                      )}
                    />
                    {!feedback.correct && (
                      <>
                        <span>Correct answer:</span>
                        <MathMarkdown
                          content={answerAsMarkdown(
                            current.type === "mcq"
                              ? (current.options || []).find(
                                  (o) => o.id === String(current.answer?.value),
                                )?.content || ""
                              : String(current.answer?.value ?? current.answer),
                          )}
                        />
                      </>
                    )}
                  </div>
                  {current.explanation && (
                    <p>
                      <MathMarkdown content={current.explanation} />
                    </p>
                  )}
                </div>
              </>
            )}
          </article>
        </section>
      )}

      {view === "results" && (
        <section className="page" ref={pageContentRef}>
          <p className="eyebrow">SPRINT COMPLETE</p>
          <h1>Round finished.</h1>
          <p className="muted">
            {activeSubject?.name} · {queue.length} questions
          </p>
          <div className="sprint-stat-grid">
            <Stat
              label="Correct"
              value={`${results.filter((r) => r.correct).length}/${queue.length}`}
            />
            <Stat
              label="Accuracy"
              value={`${Math.round((results.filter((r) => r.correct).length / queue.length) * 100)}%`}
            />
            <Stat
              label="Average time"
              value={formatTime(
                results.reduce((s, r) => s + r.timeMs, 0) /
                  Math.max(1, results.length),
              )}
            />
            <Stat
              label="Total time"
              value={formatTime(performance.now() - startedAt)}
            />
          </div>
          <button className="primary" onClick={() => setView("subject")}>
            Back to subject
          </button>{" "}
          <button className="secondary" onClick={beginSprint}>
            Retart sprint
          </button>
          <div className="panel results-list">
            <div className="attempt-review-header">
              <h2>Attempt review</h2>

              <div className="attempt-filter">
                {[
                  { label: "All", value: "all" },
                  { label: "Correct", value: "correct" },
                  { label: "Incorrect", value: "incorrect" },
                ].map((filter) => (
                  <button
                    key={filter.value}
                    className={reviewFilter === filter.value ? "active" : ""}
                    onClick={() => setReviewFilter(filter.value)}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>
            {filteredResults.map((r, i) => (
              <div className="attempt-review-row" key={r.id}>
                <span
                  className={`attempt-status ${r.correct ? "good" : "bad"}`}
                >
                  {r.correct ? "Correct" : "Incorrect"}
                </span>
                <div className="attempt-question">
                  <MathMarkdown content={r.questionSnapshot} />
                </div>
                <div className="attempt-answer">
                  <small>Your answer</small>
                  <MathMarkdown content={answerAsMarkdown(r.yourAnswer)} />
                </div>
                <div className="attempt-correct-answer">
                  {!r.correct && (
                    <>
                      <small>{!r.correct && "Correct answer"}</small>
                      <MathMarkdown
                        content={answerAsMarkdown(
                          !r.correct && r.correctAnswer,
                        )}
                      />
                    </>
                  )}
                </div>
                {r.explanation && (
                  <div className="attempt-note">
                    <small>Note</small>
                    {r.explanation ? (
                      <MathMarkdown content={r.explanation} />
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </div>
                )}
                <span className="attempt-time">{formatTime(r.timeMs)}</span>
              </div>
            ))}
            {filteredResults.length === 0 && (
              <p className="muted attempt-empty">
                No {reviewFilter === "correct" ? "correct" : "incorrect"}{" "}
                attempts found.
              </p>
            )}
          </div>
          <button className="primary" onClick={() => setView("subject")}>
            Back to subject
          </button>{" "}
          <button className="secondary" onClick={beginSprint}>
            Retart sprint
          </button>
        </section>
      )}

      {view === "analytics" && (
        <section className="page" ref={pageContentRef}>
          <p className="eyebrow">PERFORMANCE HISTORY</p>
          <h1>Subject performance</h1>
          <p className="muted">
            Sprint history is kept separately for each subject.
          </p>
          <div className="subject-grid">
            {subjects.map((s) => {
              const a = attempts.filter((x) => x.subjectId === s.id);
              const ss = sessions.filter((x) => x.subjectId === s.id);
              const good = a.filter((x) => x.correct).length;
              return (
                <article className="panel analytics-card" key={s.id}>
                  <h2>{s.name}</h2>
                  <div className="stat-grid compact">
                    <Stat label="Attempts" value={a.length} />
                    <Stat
                      label="Accuracy"
                      value={`${a.length ? Math.round((good / a.length) * 100) : 0}%`}
                    />
                    <Stat label="Sprints" value={ss.length} />
                  </div>
                  <h3>Recent sprints</h3>
                  {ss
                    .slice(-5)
                    .reverse()
                    .map((x) => (
                      <div className="result-row" key={x.id}>
                        <span>
                          {new Date(x.completedAt).toLocaleDateString()}
                        </span>
                        <b>{x.accuracy}%</b>
                        <span>
                          {x.correctCount}/{x.questionCount}
                        </span>
                        <span>{formatTime(x.totalTimeMs)}</span>
                      </div>
                    ))}
                  {!ss.length && (
                    <p className="muted">No completed sprints yet.</p>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {view === "backup" && (
        <section className="page" ref={pageContentRef}>
          <p className="eyebrow">LOCAL DATA</p>
          <h1>Data & Backup</h1>
          <p className="muted">
            Your content and history are stored in this browser using IndexedDB.
            Export backups regularly.
          </p>
          <div className="panel backup-panel">
            <h2>JSON backup</h2>
            <p className="muted">
              Exports subjects, topics, questions, attempts and sprint history.
            </p>
            <button className="primary" onClick={exportBackup}>
              Export complete backup
            </button>
            <label className="file-button">
              Restore JSON backup
              <input
                type="file"
                accept=".json,application/json"
                onChange={(e) =>
                  e.target.files?.[0] && importBackup(e.target.files[0])
                }
              />
            </label>
          </div>
          <div className="panel backup-panel">
            <h2>CSV question import</h2>
            <p className="muted">
              Import simple questions into the selected subject. Header:
              topicId,type,question,answer,options,explanation,difficulty.
              Separate MCQ options with |.
            </p>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <label className="file-button">
              Choose CSV file
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) =>
                  e.target.files?.[0] && importCsv(e.target.files[0])
                }
              />
            </label>
          </div>
          <div className="warning">
            Restoring a JSON backup replaces all current local Sprinty data.
            Export a backup first if you need to preserve it.
          </div>
        </section>
      )}

      {view === "settings" && (
        <section className="page settings-page" ref={pageContentRef}>
          <p className="eyebrow">PREFERENCES</p>
          <h1>Settings</h1>

          <p className="muted">Customize your Sprinty practice experience.</p>

          <div className="panel settings-card">
            <div className="setting-row">
              <div className="setting-info">
                <h3>Auto-Advance</h3>
                <p>
                  Automatically move to the next question after displaying
                  answer feedback.
                </p>
              </div>

              <label className="switch">
                <input
                  type="checkbox"
                  checked={preferences.autoAdvance}
                  onChange={(e) =>
                    setPreferences((prev) => ({
                      ...prev,
                      autoAdvance: e.target.checked,
                    }))
                  }
                />
                <span className="switch-slider"></span>
              </label>
            </div>

            <div className="setting-row">
              <div className="setting-info">
                <h3>Countdown duration</h3>
                <p>
                  Time to review your answer before automatically advancing.
                </p>
              </div>

              <select
                value={preferences.autoAdvanceDelay}
                disabled={!preferences.autoAdvance}
                onChange={(e) =>
                  setPreferences((prev) => ({
                    ...prev,
                    autoAdvanceDelay: Number(e.target.value),
                  }))
                }
              >
                {[1, 2, 3, 4, 5].map((seconds) => (
                  <option key={seconds} value={seconds}>
                    {seconds} seconds
                  </option>
                ))}
              </select>
            </div>

            <p className="settings-hint">
              You can always manually click Next Question to skip the countdown.
            </p>
          </div>
        </section>
      )}

      {modal === "subject" && (
        <SubjectModal
          initial={editing}
          onClose={() => {
            setModal("");
            setEditing(null);
          }}
          onSave={saveSubject}
        />
      )}
      {modal === "topic" && (
        <TopicModal
          initial={editing}
          onClose={() => {
            setModal("");
            setEditing(null);
          }}
          onSave={saveTopic}
        />
      )}
      {modal === "question" && (
        <QuestionModal
          initial={editing}
          topics={subjectTopics}
          onClose={() => {
            setModal("");
            setEditing(null);
          }}
          onSave={saveQuestion}
        />
      )}
    </main>
  );
}

function answerAsMarkdown(value) {
  const text = String(value ?? "").trim();
  if (!text || text.includes("$")) return text;
  if (/\\(pi|frac|sqrt|times|cdot|theta|alpha|beta|infty)|[\^_]/.test(text)) {
    return `$${text}$`;
  }
  return text;
}

function renderSubjectIcon(subject) {
  const icon = String(subject?.icon || "auto").trim();
  if (!icon || icon.toLowerCase() === "auto" || icon === "plus") {
    return (subject?.name || "?").trim().charAt(0).toUpperCase();
  }
  if (icon === "sigma") return "∑";
  if (icon === "type") return "ABC";
  return icon;
}

function Stat({ label, value }) {
  return (
    <div className="stat panel">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function QuestionList({ questions, topics, onEdit, onDelete, onToggle }) {
  return (
    <div className="question-list panel">
      {questions.length === 0 ? (
        <p className="empty">
          No questions found. Add a question to get started.
        </p>
      ) : (
        questions.map((q) => (
          <div className="question-item" key={q.id}>
            <div className="question-summary">
              <b>
                <MathMarkdown content={q.question?.content || ""} />
              </b>
              <small>
                {q.enabled === false ? "Disabled" : "Enabled"} ·{" "}
                {topics.find((t) => t.id === q.topicId)?.name ||
                  "Unknown topic"}{" "}
                · {q.type} · {q.difficulty || "easy"} ·{" "}
                {q.difficultyMode === "auto" ? "Automatic" : "Manual"}
              </small>
            </div>
            <div className="item-actions">
              <button onClick={() => onToggle(q)}>
                {q.enabled === false ? "Enable" : "Disable"}
              </button>
              <button onClick={() => onEdit(q)}>Edit</button>
              <button className="danger-text" onClick={() => onDelete(q)}>
                Delete
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

function SubjectModal({ initial, onClose, onSave }) {
  const [name, setName] = useState(initial?.name || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [icon, setIcon] = useState(initial?.icon || "auto");
  return (
    <Modal
      title={initial ? "Edit subject" : "Create subject"}
      onClose={onClose}
    >
      <form
        className="editor-form"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ name: name.trim(), description, icon });
        }}
      >
        <label>
          Subject name
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
          />
        </label>
        <label>
          Description
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows="3"
          />
        </label>
        <label>
          Icon
          <input
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            maxLength={4}
            placeholder="auto (first letter), ∑, ABC, 📐"
          />
          <small className="field-hint">
            Use “auto” for the subject’s first letter, or enter an emoji / short
            symbol.
          </small>
        </label>
        <div className="modal-actions">
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="primary">Save subject</button>
        </div>
      </form>
    </Modal>
  );
}
function TopicModal({ initial, onClose, onSave }) {
  const [name, setName] = useState(initial?.name || "");
  return (
    <Modal title={initial ? "Edit topic" : "Add topic"} onClose={onClose}>
      <form
        className="editor-form"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ name: name.trim() });
        }}
      >
        <label>
          Topic name
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength="60"
            autoFocus
          />
        </label>
        <div className="modal-actions">
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="primary">Save topic</button>
        </div>
      </form>
    </Modal>
  );
}
function QuestionModal({ initial, topics, onClose, onSave }) {
  const [topicId, setTopicId] = useState(
    initial?.topicId || topics[0]?.id || "",
  );
  const [type, setType] = useState(initial?.type || "text");
  const [question, setQuestion] = useState(initial?.question?.content || "");
  const [answer, setAnswer] = useState(
    initial?.type === "mcq"
      ? String(Number(initial?.answer?.value ?? 0) + 1)
      : String(initial?.answer?.value ?? initial?.answer ?? ""),
  );
  const [options, setOptions] = useState(
    (
      initial?.options || [
        { id: "a", content: "" },
        { id: "b", content: "" },
        { id: "c", content: "" },
        { id: "d", content: "" },
      ]
    )
      .map((o) => o.content)
      .join("\n"),
  );
  const [explanation, setExplanation] = useState(initial?.explanation || "");
  const [difficulty, setDifficulty] = useState(initial?.difficulty || "easy");
  const [difficultyMode, setDifficultyMode] = useState(
    initial?.difficultyMode || "manual",
  );
  const [format, setFormat] = useState(initial?.question?.format || "markdown");
  return (
    <Modal
      title={initial ? "Edit question" : "Create question"}
      onClose={onClose}
    >
      <form
        className="editor-form"
        onSubmit={(e) => {
          e.preventDefault();
          const opts =
            type === "mcq"
              ? options
                  .split("\n")
                  .map((content, i) => ({
                    id: String(i),
                    content: content.trim(),
                  }))
                  .filter((o) => o.content)
              : [];
          if (type === "mcq" && opts.length < 2) {
            alert("Add at least two options.");
            return;
          }
          onSave({
            topicId,
            type,
            question: { format, content: question },
            options: opts,
            answer: {
              type:
                type === "numeric"
                  ? "numeric"
                  : type === "mcq"
                    ? "mcq"
                    : "text",
              value:
                type === "mcq"
                  ? String(Math.max(0, Number(answer) - 1))
                  : type === "numeric"
                    ? Number(answer)
                    : answer,
            },
            explanation,
            difficulty,
            difficultyMode,
            enabled: initial?.enabled ?? true,
          });
        }}
      >
        <label>
          Topic
          <select
            required
            value={topicId}
            onChange={(e) => setTopicId(e.target.value)}
          >
            {topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Question type
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="text">Text input</option>
            <option value="numeric">Numeric input</option>
            <option value="mcq">Multiple choice</option>
          </select>
        </label>
        <label>
          Content format
          <select value={format} onChange={(e) => setFormat(e.target.value)}>
            <option value="markdown">Markdown + LaTeX</option>
            <option value="latex">LaTeX</option>
          </select>
        </label>
        <label>
          Question
          <textarea
            required
            rows="4"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Use $...$ for inline math and $$...$$ for display math."
          />
        </label>
        {type === "mcq" && (
          <label>
            Options (one per line)
            <textarea
              rows="4"
              value={options}
              onChange={(e) => setOptions(e.target.value)}
            />
            {/* <div class="custom-placeholder" id="placeholder">
              Line 1: Enter your address
              <br />
              Line 2: Include the apartment number
            </div> */}
          </label>
        )}
        <label>
          {type === "mcq"
            ? "Correct option number (A=1, B=2, C=3…)"
            : "Correct answer"}
          <input
            required
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder={
              type === "mcq" ? "e.g. 2" : "Enter the expected answer"
            }
          />
        </label>
        <label>
          Explanation
          <textarea
            rows="2"
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
          />
        </label>
        <label>
          Difficulty
          <select
            value={difficulty}
            onChange={(e) => {
              setDifficulty(e.target.value);
              setDifficultyMode("manual");
            }}
          >
            <option>easy</option>
            <option>medium</option>
            <option>hard</option>
          </select>
        </label>
        <label>
          Difficulty control
          <select
            value={difficultyMode}
            onChange={(e) => setDifficultyMode(e.target.value)}
          >
            <option value="manual">Manual</option>
            <option value="auto">Automatic</option>
          </select>
          <small className="field-hint">
            Automatic mode adjusts this question's difficulty using your
            completed sprint performance. Manual mode keeps the selected level.
          </small>
        </label>
        <div className="editor-preview">
          <small>PREVIEW</small>
          <MathMarkdown content={question} />
        </div>
        <div className="modal-actions">
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="primary">Save question</button>
        </div>
      </form>
    </Modal>
  );
}
