const now = Date.now();
const subject = (id, name, description, icon, builtIn = true) => ({
  id, name, description, icon, builtIn, enabled: true, createdAt: now, updatedAt: now
});
const topic = (id, subjectId, name) => ({
  id, subjectId, name, enabled: true, createdAt: now, updatedAt: now
});
const q = (id, subjectId, topicId, type, question, answer, extra = {}) => ({
  id, subjectId, topicId, type,
  question: { format: extra.format || "markdown", content: question },
  options: extra.options || [],
  answer: typeof answer === "object" ? answer : { type: type === "numeric" ? "numeric" : "text", value: answer },
  explanation: extra.explanation || "",
  difficulty: extra.difficulty || "easy", enabled: true, createdAt: now, updatedAt: now
});

const subjects = [
  subject("alphabet", "Alphabet Sprint", "Positions, sequences, opposite pairs and memory tricks.", "type"),
  subject("math", "Math Sprint", "Arithmetic, fractions, percentages and geometry.", "sigma")
];
const topics = [
  ...["position", "next", "previous", "pair"].map((name) => topic("alpha-" + name, "alphabet", ({
    position: "Alphabet positions", next: "Next letter", previous: "Previous letter", pair: "Opposite pairs"
  })[name])),
  ...["squares", "cubes", "fractions", "percentages", "geometry-2d", "geometry-3d"].map((id) => topic(id, "math", ({
    squares: "Squares", cubes: "Cubes", fractions: "Fractions", percentages: "Percentages",
    "geometry-2d": "2D Geometry", "geometry-3d": "3D Geometry"
  })[id]))
];
const questions = [];

// Alphabet: preserve the four existing practice modes as generated question pools.
const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
letters.forEach((letter, index) => {
  const positionNotes = {
    A: "A starts the alphabet, so its position is 1.",
    B: "B is the 2nd letter.",
    F: "**F6** Function key, **F**-1**6** Fighter Jet",
    G: "G-7 Summit",
    H: "H->8",
    I: "Intel i-9 (I is the 9th letter).",
    J: "Samsung **J-10**",
    K: "Panjab **K**ings **XI(11)**",
    L: "**1**.**2** **l**itre car engine",
    M: "**M**ein tera(**13**)",
    N: "N(14) after M(13)",
    O: "**O**xigen-**15** (Atomic mass of a single oxygen atom 15.999)",
    P: "P-16(Phosphorus 16 neutrons)",
    Q: "Queen at age 17",
    R: "Raja at age 18",
    S: "Samsung S-19",
    T: "T-20 Cricket format",
    U: "**U**ranium **21**",
    V: "**V**ictory **22**, ✌️✌️",
    W: "23, Shift 3 90° right",
    X: "**X-24**, Mutant of wolverine",
    Y: "25",
    Z: "26",
  };
  questions.push(q("alpha-position-" + letter,
    "alphabet",
    "alpha-position",
    "numeric",
    `What is the position of **${letter}** in the alphabet?`,
    { type: "numeric", value: index + 1, tolerance: 0 },
    {
      explanation: positionNotes[letter] || ""
    }
  ));
  if (index < 25) questions.push(q("alpha-next-" + letter, "alphabet", "alpha-next", "text",
    `Which letter comes after **${letter}**?`, letters[index + 1]));
  if (index > 0) questions.push(q("alpha-previous-" + letter, "alphabet", "alpha-previous", "text",
    `Which letter comes before **${letter}**?`, letters[index - 1]));
  const pairNotes = {
    A: "A-Z",
    Z: "A-Z",
    B: "**B**o**Y**",
    Y: "**B**o**Y**",
    C: "**C**rax**X**",
    X: "**C**rax**X**",
    D: "Mountain **D**e**W**",
    W: "Mountain **D**e**W**",
    E: "**E**lectric **V**ehicle",
    V: "**E**lectric **V**ehicle",
    F: "**F**l**U**, **FU**",
    U: "**F**l**U**, **FU**",
    G: "**G**ujarat **T**itens, **G**ran **T**urismo, **GT**-650",
    T: "**G**ujarat **T**itens, **G**ran **T**urismo, **GT**-650",
    H: "**H**igh **S**chool",
    S: "**H**igh **S**chool",
    I: "**I**nfra**R**ed light",
    R: "**I**nfra**R**ed light",
    J: "JQ-No single word in vocab",
    Q: "JQ-No single word in vocab",
    K: "**PK** movie, **P**anjab **K**ings 11",
    P: "**PK** movie, **P**anjab **K**ings 11",
    L: "**LO**ve",
    O: "**LO**ve",
    M: "MN",
    N: "MN",
  };
  questions.push(q(
    "alpha-pair-" + letter,
    "alphabet",
    "alpha-pair",
    "text",
    `What is the opposite pair of **${letter}**?`,
    letters[25 - index],
    {
      explanation: pairNotes[letter] || ""
    }
  ));
});

for (let n = 1; n <= 30; n++) {
  questions.push(q("math-square-" + n, "math", "squares", "numeric", `What is $${n}^2$?`, { type: "numeric", value: n * n, tolerance: 0 }));
}
for (let n = 1; n <= 15; n++) {
  questions.push(q("math-cube-" + n, "math", "cubes", "numeric", `What is $${n}^3$?`, { type: "numeric", value: n * n * n, tolerance: 0 }));
}
// [
//   [
//     "What is $1/2$ as a percentage?",
//     "50",
//     "Half means 50%."
//   ],
//   [
//     "What is $1/4$ as a percentage?",
//     "25",
//     "One quarter = 25%."
//   ],
//   [
//     "What is $3/4$ as a percentage?",
//     "75",
//     "Three quarters = 75%."
//   ],
//   [
//     "What is $1/5$ as a percentage?",
//     "20",
//     "One fifth = 20%."
//   ],
//   [
//     "What is $2/5$ as a percentage?",
//     "40",
//     "Two fifths = 40%."
//   ]
// ].forEach(([question, answer, note], i) =>
//   questions.push(q(
//     "math-fraction-" + i,
//     "math",
//     "fractions",
//     "numeric",
//     question,
//     {
//       type: "numeric",
//       value: Number(answer),
//       tolerance: 0
//     },
//     {
//       explanation: note
//     }
//   ))
// );
[
  ["What is $1/2$ as a percentage?", "50"],
  ["What is $1/4$ as a percentage?", "25"],
  ["What is $3/4$ as a percentage?", "75"],
  ["What is $1/5$ as a percentage?", "20"],
  ["What is $2/5$ as a percentage?", "40"]
].forEach(([question, answer], i) => questions.push(q("math-fraction-" + i, "math", "fractions", "numeric", question,
  { type: "numeric", value: Number(answer), tolerance: 0 }, { explanation: `${answer}%` })));
[
  ["What is 20% of 150?", 30],
  ["What is 15% of 200?", 30],
  ["What is 25% of 80?", 20],
  ["What is 10% of 450?", 45]
].forEach(([question, answer], i) => questions.push(q("math-percent-" + i, "math", "percentages", "numeric", question,
  { type: "numeric", value: answer, tolerance: 0 })));
/*
const geometry = [
  [
    "What is the area of a rectangle?",
    ["$l+w$", "$2(l+w)$", "$l\\times w$", "$l^2$"],
    "$l\\times w$",
    "geometry-2d",
    "Multiply length by breadth. Remember: Area = length × width."
  ],
  [
    "What is the perimeter of a square?",
    ["$4a$", "$a^2$", "$2a$", "$4a^2$"],
    "$4a$",
    "geometry-2d",
    "A square has four equal sides, so add all four sides."
  ],
  [
    "What is the area of a circle?",
    ["$2\\pi r$", "$\\pi r^2$", "$\\pi d$", "$4\\pi r^2$"],
    "$\\pi r^2$",
    "geometry-2d",
    "Remember: Area uses radius squared. Circumference uses 2πr."
  ],
  [
    "What is the volume of a cube?",
    ["$6a^2$", "$4a$", "$a^3$", "$3a^2$"],
    "$a^3$",
    "geometry-3d",
    "Volume of a cube = side × side × side."
  ],
  [
    "What is the volume of a cylinder?",
    ["$2\\pi rh$", "$\\pi r^2h$", "$\\frac{4}{3}\\pi r^3$", "$\\pi rl$"],
    "$\\pi r^2h$",
    "geometry-3d",
    "Think of a cylinder as a circular base extended through its height."
  ],
  [
    "What is the volume of a sphere?",
    ["$4\\pi r^2$", "$\\pi r^3$", "$\\frac{4}{3}\\pi r^3$", "$2\\pi r^2$"],
    "$\\frac{4}{3}\\pi r^3$",
    "geometry-3d",
    "Remember the coefficient 4/3 and radius cubed."
  ]
];

geometry.forEach(
  ([question, options, answer, topicId, note], i) =>
    questions.push(
      q(
        "math-geometry-" + i,
        "math",
        topicId,
        "mcq",
        question,
        {
          type: "mcq",
          value: String(options.indexOf(answer))
        },
        {
          format: "markdown",
          options: options.map((content, j) => ({
            id: String(j),
            content
          })),
          explanation: note
        }
      )
    )
);
*/
const geometry = [
  ["What is the area of a rectangle?", ["$l+w$", "$2(l+w)$", "$l\\times w$", "$l^2$"], "$l\\times w$", "geometry-2d"],
  ["What is the perimeter of a square?", ["$4a$", "$a^2$", "$2a$", "$4a^2$"], "$4a$", "geometry-2d"],
  ["What is the area of a circle?", ["$2\\pi r$", "$\\pi r^2$", "$\\pi d$", "$4\\pi r^2$"], "$\\pi r^2$", "geometry-2d"],
  ["What is the volume of a cube?", ["$6a^2$", "$4a$", "$a^3$", "$3a^2$"], "$a^3$", "geometry-3d"],
  ["What is the volume of a cylinder?", ["$2\\pi rh$", "$\\pi r^2h$", "$\\frac{4}{3}\\pi r^3$", "$\\pi rl$"], "$\\pi r^2h$", "geometry-3d"],
  ["What is the volume of a sphere?", ["$4\\pi r^2$", "$\\pi r^3$", "$\\frac{4}{3}\\pi r^3$", "$2\\pi r^2$"], "$\\frac{4}{3}\\pi r^3$", "geometry-3d"]
];
geometry.forEach(([question, options, answer, topicId], i) => questions.push(q(
  "math-geometry-" + i, "math", topicId, "mcq", question, { type: "mcq", value: String(options.indexOf(answer)) },
  { format: "markdown", options: options.map((content, j) => ({ id: String(j), content })), explanation: `Correct formula: ${answer}` }
)));

export const seedData = { subjects, topics, questions };
