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
  difficulty: extra.difficulty || "easy",
  difficultyMode: extra.difficultyMode || "auto", enabled: true, createdAt: now, updatedAt: now
});

const subjects = [
  subject("alphabet", "Alphabet Sprint", "Positions, sequences, opposite pairs and memory tricks.", "type"),
  subject("math", "Math Sprint", "Arithmetic, fractions, percentages, trigonometry, and geometry.", "sigma")
];
const topics = [
  ...["position", "next", "previous", "pair"].map((name) => topic("alpha-" + name, "alphabet", ({
    position: "Alphabet positions", next: "Next letter", previous: "Previous letter", pair: "Opposite pairs"
  })[name])),
  ...["squares", "cubes", "fractions", "percentages", "geometry-2d", "geometry-3d", "trigonometry"].map((id) => topic(id, "math", ({
    squares: "Squares", cubes: "Cubes", fractions: "Fractions", percentages: "Percentages",
    "geometry-2d": "2D Geometry", "geometry-3d": "3D Geometry", trigonometry: "Trigonometry"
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
    G: "**G**-**7** Summit",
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
    T: "**T**-**20** Cricket format",
    U: "**U**ranium **21**",
    V: "**V**ictory **22**, ✌️✌️",
    W: "23, Shift 3 90° right",
    X: "**X**-**24**, Mutant of wolverine",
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
    `Which letter comes AFTER **${letter}**?`, letters[index + 1]));
  if (index > 0) questions.push(q("alpha-previous-" + letter, "alphabet", "alpha-previous", "text",
    `Which letter comes BEFORE **${letter}**?`, letters[index - 1]));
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

// Combine the range from 2 to 36 with your specific numbers
const numbers = [...Array(35).keys()].map(i => i + 2).concat([38, 44, 56, 64]);
// [...Array(35).keys()].map(i => i + 2) generates an array of numbers from 2 up to 36.

// .concat([38, 44, 56, 64]) appends your extra numbers to the end of that array.

// The for...of loop then iterates through every number in this combined list, generating the square questions for all of them seamlessly.
for (const n of numbers) {
  questions.push(q("math-square-" + n, "math", "squares", "numeric", `What is $${n}^2$?`, { type: "numeric", value: n * n, tolerance: 0 }));
}
for (let n = 2; n <= 16; n++) {
  questions.push(q("math-cube-" + n, "math", "cubes", "numeric", `What is $${n}^3$?`, { type: "numeric", value: n * n * n, tolerance: 0 }));
}
[
  ["What is $1/2$ as a percentage?", 50],
  ["What is $3/2$ as a percentage?", 150],
  ["What is $5/2$ as a percentage?", 250],
  ["What is $1/3$ as a percentage?", 33.33],
  ["What is $2/3$ as a percentage?", 66.66],
  ["What is $4/3$ as a percentage?", 133.33],
  ["What is $5/3$ as a percentage?", 166.66],
  ["What is $1/4$ as a percentage?", 25],
  ["What is $3/4$ as a percentage?", 75],
  ["What is $5/4$ as a percentage?", 125],
  ["What is $1/5$ as a percentage?", 20],
  ["What is $2/5$ as a percentage?", 40],
  ["What is $3/5$ as a percentage?", 60],
  ["What is $4/5$ as a percentage?", 80],
  ["What is $6/5$ as a percentage?", 120],
  ["What is $1/6$ as a percentage?", 16.66],
  ["What is $2/6$ as a percentage?", 33.33],
  ["What is $3/6$ as a percentage?", 50],
  ["What is $4/6$ as a percentage?", 66.66],
  ["What is $5/6$ as a percentage?", 83.33],
  ["What is $1/7$ as a percentage?", 14.28],
  ["What is $1/14$ as a percentage?", 7.14],
  ["What is $1/8$ as a percentage?", 12.5, "TABLE of 125"],
  ["What is $2/8$ as a percentage?", 25, "TABLE of 125"],
  ["What is $3/8$ as a percentage?", 37.5, "TABLE of 125"],
  ["What is $4/8$ as a percentage?", 50, "TABLE of 125"],
  ["What is $5/8$ as a percentage?", 62.5, "TABLE of 125"],
  ["What is $6/8$ as a percentage?", 75, "TABLE of 125"],
  ["What is $7/8$ as a percentage?", 87.5, "TABLE of 125"],
  ["What is $9/8$ as a percentage?", 112.5, "TABLE of 125"],
  ["What is $1/9$ as a percentage?", 11.11, "TABLE of 11"],
  ["What is $2/9$ as a percentage?", 22.22, "TABLE of 11"],
  ["What is $3/9$ as a percentage?", 33.33, "TABLE of 11"],
  ["What is $4/9$ as a percentage?", 44.44, "TABLE of 11"],
  ["What is $5/9$ as a percentage?", 55.55, "TABLE of 11"],
  ["What is $6/9$ as a percentage?", 66.66, "TABLE of 11"],
  ["What is $7/9$ as a percentage?", 77.77, "TABLE of 11"],
  ["What is $8/9$ as a percentage?", 88.88, "TABLE of 11"],
  ["What is $10/9$ as a percentage?", 111.11, "TABLE of 11"],
  ["What is $1/10$ as a percentage?", 10],
  ["What is $2/10$ as a percentage?", 20],
  ["What is $3/10$ as a percentage?", 30],
  ["What is $4/10$ as a percentage?", 40],
  ["What is $5/10$ as a percentage?", 50],
  ["What is $6/10$ as a percentage?", 60],
  ["What is $7/10$ as a percentage?", 70],
  ["What is $8/10$ as a percentage?", 80],
  ["What is $9/10$ as a percentage?", 90],
  ["What is $11/10$ as a percentage?", 110],
  ["What is $1/11$ as a percentage?", 9.09, "TABLE of 9"],
  ["What is $2/11$ as a percentage?", 18.18, "TABLE of 9"],
  ["What is $3/11$ as a percentage?", 27.27, "TABLE of 9"],
  ["What is $4/11$ as a percentage?", 36.36, "TABLE of 9"],
  ["What is $5/11$ as a percentage?", 45.45, "TABLE of 9"],
  ["What is $6/11$ as a percentage?", 54.54, "TABLE of 9"],
  ["What is $7/11$ as a percentage?", 63.63, "TABLE of 9"],
  ["What is $8/11$ as a percentage?", 72.72, "TABLE of 9"],
  ["What is $9/11$ as a percentage?", 81.81, "TABLE of 9"],
  ["What is $10/11$ as a percentage?", 90.90, "TABLE of 9"],
  ["What is $12/11$ as a percentage?", 109.09],
].forEach(([question, answer, note], i) => questions.push(q("math-fraction-" + i, "math", "fractions", "numeric", question,
  { type: "numeric", value: answer, tolerance: 0 }, { explanation: note || `${answer}%` })));
// [
//   ["What is 20% of 150?", 30],
//   ["What is 15% of 200?", 30],
//   ["What is 25% of 80?", 20],
//   ["What is 10% of 450?", 45]
//   ["Value of $14\\frac{1}{2}$%", ["$\\frac{1}{7}$", "$\\frac{1}{14}$"], "$\\frac{1}{7}$"]
// ].forEach(([question, answer], i) => questions.push(q("math-percent-" + i, "math", "percentages", "numeric", question,
//   { type: "numeric", value: answer, tolerance: 0 })));


const percentageQuestions = [
  // Numeric questions
  {
    type: "numeric",
    question: "What is 20% of 150?",
    answer: 30,
    note: "20% = 1/5. Therefore, 150 ÷ 5 = 30."
  },
  {
    type: "numeric",
    question: "What is 15% of 200?",
    answer: 30,
    note: "15% of 200 = (15 × 200) / 100 = 30."
  },
  {
    type: "numeric",
    question: "What is 25% of 80?",
    answer: 20,
    note: "25% means one-fourth. 80 ÷ 4 = 20."
  },
  {
    type: "numeric",
    question: "What is 10% of 450?",
    answer: 45,
    note: "10% means one-tenth. 450 ÷ 10 = 45."
  },

  // MCQ questions: Percentage to fraction conversion
  {
    type: "mcq",
    question: "Value of $14\\frac{2}{7}\\%$",
    options: ["$\\frac{1}{7}$", "$\\frac{1}{14}$", "$\\frac{2}{7}$", "$\\frac{1}{28}$"],
    answer: "$\\frac{1}{7}$",
    note: "14 2/7 = 100/7. Dividing by 100 gives 1/7."
  },
  {
    type: "mcq",
    question: "Value of $12\\frac{1}{2}\\%$",
    options: ["$\\frac{1}{4}$", "$\\frac{1}{8}$", "$\\frac{1}{16}$", "$\\frac{1}{12}$"],
    answer: "$\\frac{1}{8}$",
    note: "12 1/2 = 25/2. Therefore, (25/2) ÷ 100 = 1/8."
  },
  {
    type: "mcq",
    question: "Value of $37\\frac{1}{2}\\%$",
    options: ["$\\frac{3}{4}$", "$\\frac{3}{16}$", "$\\frac{3}{8}$", "$\\frac{1}{8}$"],
    answer: "$\\frac{3}{8}$",
    note: "37 1/2 = 75/2. Dividing by 100 gives 3/8."
  },
  {
    type: "mcq",
    question: "Value of $9\\frac{1}{11}\\%$",
    options: ["$\\frac{1}{9}$", "$\\frac{1}{11}$", "$\\frac{1}{22}$", "$\\frac{1}{10}$"],
    answer: "$\\frac{1}{11}$",
    note: "9 1/11 = 100/11. Dividing by 100 gives 1/11."
  },
  {
    type: "mcq",
    question: "Value of $27\\frac{3}{11}\\%$",
    options: ["$\\frac{3}{22}$", "$\\frac{3}{10}$", "$\\frac{3}{11}$", "$\\frac{2}{11}$"],
    answer: "$\\frac{3}{11}$",
    note: "27 3/11 = 300/11. Dividing by 100 gives 3/11."
  },
  {
    type: "mcq",
    question: "Value of $11\\frac{1}{9}\\%$",
    options: ["$\\frac{1}{18}$", "$\\frac{1}{8}$", "$\\frac{1}{9}$", "$\\frac{1}{10}$"],
    answer: "$\\frac{1}{9}$",
    note: "11 1/9 = 100/9. Dividing by 100 gives 1/9."
  },
  {
    type: "mcq",
    question: "Value of $55\\frac{5}{9}\\%$",
    options: ["$\\frac{5}{18}$", "$\\frac{5}{10}$", "$\\frac{5}{9}$", "$\\frac{4}{9}$"],
    answer: "$\\frac{5}{9}$",
    note: "55 5/9 = 500/9. Dividing by 100 gives 5/9."
  },
  {
    type: "mcq",
    question: "Value of $33\\frac{1}{3}\\%$",
    options: ["$\\frac{1}{6}$", "$\\frac{1}{2}$", "$\\frac{1}{3}$", "$\\frac{2}{3}$"],
    answer: "$\\frac{1}{3}$",
    note: "33 1/3 = 100/3. Dividing by 100 gives 1/3."
  },
  {
    type: "mcq",
    question: "Value of $16\\frac{2}{3}\\%$",
    options: ["$\\frac{1}{3}$", "$\\frac{1}{9}$", "$\\frac{1}{6}$", "$\\frac{1}{12}$"],
    answer: "$\\frac{1}{6}$",
    note: "16 2/3 = 500/3. Dividing by 100 gives 5/3 × 1/100 = 1/6."
  },
  {
    type: "mcq",
    question: "Value of $6\\frac{2}{3}\\%$",
    options: ["$\\frac{1}{10}$", "$\\frac{1}{12}$", "$\\frac{1}{15}$", "$\\frac{1}{20}$"],
    answer: "$\\frac{1}{15}$",
    note: "6 2/3 = 20/3. Dividing by 100 gives 1/15."
  }
];

// Generate questions
percentageQuestions.forEach((item, i) => {
  if (item.type === "numeric") {
    questions.push(
      q(
        "math-percent-" + i,
        "math",
        "percentages",
        "numeric",
        item.question,
        {
          type: "numeric",
          value: item.answer,
          tolerance: 0
        },
        {
          explanation: item.note
        }
      )
    );
  } else {
    questions.push(
      q(
        "math-percent-" + i,
        "math",
        "percentages",
        "mcq",
        item.question,
        {
          type: "mcq",
          value: String(item.options.indexOf(item.answer))
        },
        {
          format: "markdown",
          options: item.options.map((content, j) => ({
            id: String(j),
            content
          })),
          explanation: item.note
        }
      )
    );
  }
});

const geometry = [
  ["What is the perimeter of a square?", ["$4a$", "$a^2$", "$2a$", "$4a^2$"], "$4a$", "geometry-2d"],
  // Area of a square
  [
    "What is the area of a square with side length a?",
    ["$a^2$", "$4a$", "$2a$", "$a^3$"],
    "$a^2$",
    "geometry-2d"
  ],
  // Perimeter of a rectangle
  [
    "What is the perimeter of a rectangle?",
    ["$2(l + w)$", "$l \\times w$", "$4l$", "$l + w$"],
    "$2(l + w)$",
    "geometry-2d"
  ],
  [
    "What is the area of a RECTANGLE?",
    ["$l+w$", "$2(l+w)$", "$l\\times w$", "$l^2$"],
    "$l\\times w$",
    "geometry-2d"
  ],
  // Perimeter of a triangle
  [
    "What is the perimeter of a triangle with sides a, b, and c?",
    ["$a + b + c$", "$a \\times b \\times c$", "$2(a + b)$", "$a^2 + b^2$"],
    "$a + b + c$",
    "geometry-2d"
  ],
  // Area of a triangle
  [
    "What is the area of a triangle with base b and height h?",
    ["$\\frac{1}{2}bh$", "$bh$", "$2bh$", "$\\frac{1}{3}bh$"],
    "$\\frac{1}{2}bh$",
    "geometry-2d"
  ],
  // Perimeter of a parallelogram
  [
    "What is the perimeter of a parallelogram with side lengths a and b?",
    ["$2(a + b)$", "$a \\times b$", "$4a$", "$a + b$"],
    "$2(a + b)$",
    "geometry-2d"
  ],
  // Area of a parallelogram
  [
    "What is the area of a parallelogram with base b and height h?",
    ["$bh$", "$\\frac{1}{2}bh$", "$2bh$", "$b+h$"],
    "$bh$",
    "geometry-2d"
  ],
  // Perimeter of a trapezium
  [
    "What is the perimeter of a trapezium with sides a, b, c, and d?",
    ["$a + b + c + d$", "$2(a + b)$", "$a \\times b \\times c \\times d$", "$4(a + b)$"],
    "$a + b + c + d$",
    "geometry-2d"
  ],

  // Area of a trapezium
  [
    "What is the area of a trapezium with parallel sides a and b, and height h?",
    ["$\\frac{1}{2}(a + b)h$", "$(a + b)h$", "$\\frac{1}{3}(a + b)h$", "$\\frac{1}{2}ab h$"],
    "$\\frac{1}{2}(a + b)h$",
    "geometry-2d"
  ],
  // Circumference of a circle
  [
    "What is the circumference of a circle?",
    ["$2\\pi r$", "$\\pi r^2$", "$\\pi d^2$", "$4\\pi r$"],
    "$2\\pi r$",
    "geometry-2d"
  ],
  ["What is the area of a circle?", ["$2\\pi r$", "$\\pi r^2$", "$\\pi d$", "$4\\pi r^2$"], "$\\pi r^2$", "geometry-2d"],
  // Circumference/Perimeter of a semi-circle
  [
    "What is the perimeter of a semi-circle with radius r?",
    ["$\\pi r + 2r$", "$2\\pi r$", "$\\pi r$", "$\\pi r + r$"],
    "$\\pi r + 2r$",
    "geometry-2d"
  ],
  // Area of a semi-circle
  [
    "What is the area of a semi-circle with radius r?",
    ["$\\frac{1}{2}\\pi r^2$", "$\\pi r^2$", "$2\\pi r^2$", "$\\frac{1}{4}\\pi r^2$"],
    "$\\frac{1}{2}\\pi r^2$",
    "geometry-2d"
  ],


  // Surface area of a cube
  [
    "What is the total surface area of a cube with side length a?",
    ["$6a^2$", "$4a^2$", "$a^3$", "$12a^2$"],
    "$6a^2$",
    "geometry-3d"
  ],
  ["What is the volume of a cube?", ["$6a^2$", "$4a$", "$a^3$", "$3a^2$"], "$a^3$", "geometry-3d"],

  // Volume of a cuboid
  [
    "What is the volume of a cuboid with length l, width w, and height h?",
    ["$lwh$", "$2(lw + wh + hl)$", "$l + w + h$", "$2lwh$"],
    "$lwh$",
    "geometry-3d"
  ],
  // Surface area of a cuboid
  [
    "What is the total surface area of a cuboid with length l, width w, and height h?",
    ["$2(lw + wh + hl)$", "$lwh$", "$2(l + w + h)$", "$lw + wh + hl$"],
    "$2(lw + wh + hl)$",
    "geometry-3d"
  ],
  // Surface area of a cylinder
  [
    "What is the total surface area of a cylinder with radius r and height h?",
    ["$2\\pi r(r + h)$", "$2\\pi rh$", "$\\pi r^2h$", "$2\\pi r^2 + \\pi rh$"],
    "$2\\pi r(r + h)$",
    "geometry-3d"
  ],
  ["What is the volume of a cylinder?", ["$2\\pi rh$", "$\\pi r^2h$", "$\\frac{4}{3}\\pi r^3$", "$\\pi rl$"], "$\\pi r^2h$", "geometry-3d"],

  // Surface area of a sphere
  [
    "What is the surface area of a sphere with radius r?",
    ["$4\\pi r^2$", "$2\\pi r^2$", "$\\frac{4}{3}\\pi r^3$", "$4\\pi r$"],
    "$4\\pi r^2$",
    "geometry-3d"
  ],

  ["What is the volume of a sphere?", ["$4\\pi r^2$", "$\\pi r^3$", "$\\frac{4}{3}\\pi r^3$", "$2\\pi r^2$"], "$\\frac{4}{3}\\pi r^3$", "geometry-3d"],


  // Volume of a hemisphere
  [
    "What is the volume of a hemisphere with radius r?",
    ["$\\frac{2}{3}\\pi r^3$", "$\\frac{4}{3}\\pi r^3$", "$2\\pi r^3$", "$\\frac{1}{2}\\pi r^3$"],
    "$\\frac{2}{3}\\pi r^3$",
    "geometry-3d"
  ],
  // Surface area of a hemisphere
  [
    "What is the total surface area of a solid hemisphere with radius r?",
    ["$3\\pi r^2$", "$2\\pi r^2$", "$4\\pi r^2$", "$\\frac{3}{2}\\pi r^2$"],
    "$3\\pi r^2$",
    "geometry-3d"
  ],
  // Volume of a cone
  [
    "What is the volume of a cone with radius r and height h?",
    ["$\\frac{1}{3}\\pi r^2h$", "$\\pi r^2h$", "$\\frac{1}{3}\\pi rl$", "$ \\pi rl$"],
    "$\\frac{1}{3}\\pi r^2h$",
    "geometry-3d"
  ],
  // Surface area of a cone
  [
    "What is the total surface area of a cone with radius r and slant height l?",
    ["$\\pi r(r + l)$", "$\\pi rl$", "$2\\pi r(r + l)$", "$\\frac{1}{3}\\pi r(r + l)$"],
    "$\\pi r(r + l)$",
    "geometry-3d"
  ]
];
geometry.forEach(([question, options, answer, topicId], i) => questions.push(q(
  "math-geometry-" + i, "math", topicId, "mcq", question, { type: "mcq", value: String(options.indexOf(answer)) },
  { format: "markdown", options: options.map((content, j) => ({ id: String(j), content })), explanation: `Correct formula: ${answer}` }
)));

const trigonometry = [
  // Basic Ratios (SOH CAH TOA)
  [
    "In a right-angled triangle, what is $\\sin \\theta$?",
    ["$\\frac{\\text{Opposite}}{\\text{Hypotenuse}}$", "$\\frac{\\text{Adjacent}}{\\text{Hypotenuse}}$", "$\\frac{\\text{Opposite}}{\\text{Adjacent}}$", "$\\frac{\\text{Hypotenuse}}{\\text{Opposite}}$"],
    "$\\frac{\\text{Opposite}}{\\text{Hypotenuse}}$"
  ],
  [
    "In a right-angled triangle, what is $\\cos \\theta$?",
    ["$\\frac{\\text{Adjacent}}{\\text{Hypotenuse}}$", "$\\frac{\\text{Opposite}}{\\text{Hypotenuse}}$", "$\\frac{\\text{Opposite}}{\\text{Adjacent}}$", "$\\frac{\\text{Hypotenuse}}{\\text{Adjacent}}$"],
    "$\\frac{\\text{Adjacent}}{\\text{Hypotenuse}}$"
  ],
  [
    "In a right-angled triangle, what is $\\tan \\theta$?",
    ["$\\frac{\\text{Opposite}}{\\text{Adjacent}}$", "$\\frac{\\text{Adjacent}}{\\text{Opposite}}$", "$\\frac{\\text{Opposite}}{\\text{Hypotenuse}}$", "$\\frac{\\text{Adjacent}}{\\text{Hypotenuse}}$"],
    "$\\frac{\\text{Opposite}}{\\text{Adjacent}}$"
  ],

  // Reciprocal & Quotient Identities
  [
    "Which ratio is equal to $\\csc \\theta$ (or $\\text{cosec}\\,\\theta$)?",
    ["$\\frac{1}{\\sin \\theta}$", "$\\frac{1}{\\cos \\theta}$", "$\\frac{1}{\\tan \\theta}$", "$\\frac{\\cos \\theta}{\\sin \\theta}$"],
    "$\\frac{1}{\\sin \\theta}$"
  ],
  [
    "Which ratio is equal to $\\sec \\theta$?",
    ["$\\frac{1}{\\cos \\theta}$", "$\\frac{1}{\\sin \\theta}$", "$\\frac{1}{\\cot \\theta}$", "$\\frac{\\sin \\theta}{\\cos \\theta}$"],
    "$\\frac{1}{\\cos \\theta}$"
  ],
  [
    "What is $\\tan \\theta$ in terms of $\\sin \\theta$ and $\\cos \\theta$?",
    ["$\\frac{\\sin \\theta}{\\cos \\theta}$", "$\\frac{\\cos \\theta}{\\sin \\theta}$", "$\\sin \\theta \\cdot \\cos \\theta$", "$1 - \\cos \\theta$"],
    "$\\frac{\\sin \\theta}{\\cos \\theta}$"
  ],
  [
    "What is $\\cot \\theta$ in terms of $\\sin \\theta$ and $\\cos \\theta$?",
    ["$\\frac{\\cos \\theta}{\\sin \\theta}$", "$\\frac{\\sin \\theta}{\\cos \\theta}$", "$\\frac{1}{\\sin \\theta}$", "$\\frac{1}{\\cos \\theta}$"],
    "$\\frac{\\cos \\theta}{\\sin \\theta}$"
  ],

  // Pythagorean Identities
  [
    "What is $\\sin^2 \\theta + \\cos^2 \\theta$ equal to?",
    ["$1$", "$0$", "$-1$", "$2$"],
    "$1$"
  ],
  [
    "What is $1 + \\tan^2 \\theta$ equal to?",
    ["$\\sec^2 \\theta$", "$\\csc^2 \\theta$", "$\\cot^2 \\theta$", "$\\sin^2 \\theta$"],
    "$\\sec^2 \\theta$"
  ],
  [
    "What is $1 + \\cot^2 \\theta$ equal to?",
    ["$\\csc^2 \\theta$", "$\\sec^2 \\theta$", "$\\tan^2 \\theta$", "$\\cos^2 \\theta$"],
    "$\\csc^2 \\theta$"
  ],

  // Complementary Angle Identities
  [
    "What is $\\sin(90^\\circ - \\theta)$ equal to?",
    ["$\\cos \\theta$", "$\\sin \\theta$", "$\\tan \\theta$", "$-\\cos \\theta$"],
    "$\\cos \\theta$"
  ],
  [
    "What is $\\tan(90^\\circ - \\theta)$ equal to?",
    ["$\\cot \\theta$", "$\\tan \\theta$", "$\\sec \\theta$", "$\\csc \\theta$"],
    "$\\cot \\theta$"
  ],
  [
    "What is $\\sec(90^\\circ - \\theta)$ equal to?",
    ["$\\csc \\theta$", "$\\sec \\theta$", "$\\cos \\theta$", "$\\cot \\theta$"],
    "$\\csc \\theta$"
  ],

  // Standard Angle Values
  [
    "What is the value of $\\sin 30^\\circ$?",
    ["$\\frac{1}{2}$", "$\\frac{\\sqrt{3}}{2}$", "$\\frac{1}{\\sqrt{2}}$", "$1$"],
    "$\\frac{1}{2}$"
  ],
  [
    "What is the value of $\\cos 60^\\circ$?",
    ["$\\frac{1}{2}$", "$\\frac{\\sqrt{3}}{2}$", "$\\frac{1}{\\sqrt{2}}$", "$0$"],
    "$\\frac{1}{2}$"
  ],
  [
    "What is the value of $\\tan 45^\\circ$?",
    ["$1$", "$0$", "$\\sqrt{3}$", "$\\frac{1}{\\sqrt{3}}$"],
    "$1$"
  ],
  [
    "What is the value of $\\sin 60^\\circ$?",
    ["$\\frac{\\sqrt{3}}{2}$", "$\\frac{1}{2}$", "$\\frac{1}{\\sqrt{2}}$", "$\\sqrt{3}$"],
    "$\\frac{\\sqrt{3}}{2}$"
  ],
  [
    "What is the value of $\\tan 60^\\circ$?",
    ["$\\sqrt{3}$", "$\\frac{1}{\\sqrt{3}}$", "$1$", "$\\frac{\\sqrt{3}}{2}$"],
    "$\\sqrt{3}$"
  ],
  [
    "What is the value of $\\cos 30^\\circ$?",
    ["$\\frac{\\sqrt{3}}{2}$", "$\\frac{1}{2}$", "$\\frac{1}{\\sqrt{2}}$", "$0$"],
    "$\\frac{\\sqrt{3}}{2}$"
  ],
  [
    "What is the value of $\\sin 45^\\circ$?",
    ["$\\frac{1}{\\sqrt{2}}$", "$\\frac{1}{2}$", "$\\frac{\\sqrt{3}}{2}$", "$1$"],
    "$\\frac{1}{\\sqrt{2}}$"
  ]
];

trigonometry.forEach(([question, options, answer], i) => questions.push(q(
  "math-trig-" + i,
  "math",
  "trigonometry",
  "mcq",
  question,
  { type: "mcq", value: String(options.indexOf(answer)) },
  {
    format: "markdown",
    options: options.map((content, j) => ({ id: String(j), content })),
    explanation: `Correct formula/value: ${answer}`
  }
)));
export const seedData = { subjects, topics, questions };
