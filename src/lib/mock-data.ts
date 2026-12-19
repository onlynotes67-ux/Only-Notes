import type { Category, Course, ExamType, QuestionPaper, Trimester } from "@/types";
import { importanceFromRepetition } from "@/lib/importance";

// [code, title, category, semester]. Sample curriculum: check against the official UIU EEE syllabus.
type Row = [string, string, Category, number];
const rows: Row[] = [
  ["ENG 1011", "English I", "GED / Humanities", 1],
  ["MATH 1151", "Differential Calculus", "Math & Science", 1],
  ["PHY 2105", "Physics I", "Math & Science", 1],
  ["CSE 1110", "Introduction to Programming", "CSE / Computing", 1],
  ["ENG 1013", "English II", "GED / Humanities", 2],
  ["MATH 1251", "Integral Calculus", "Math & Science", 2],
  ["CHEM 1115", "Chemistry", "Math & Science", 2],
  ["EEE 1101", "Introduction to Electrical Engineering", "Core EEE", 2],
  ["MATH 2183", "Differential Equations", "Math & Science", 3],
  ["PHY 2106", "Physics II", "Math & Science", 3],
  ["EEE 2101", "Electrical Circuits I", "Core EEE", 3],
  ["HUM 2101", "Bangladesh Studies", "GED / Humanities", 4],
  ["EEE 2103", "Electrical Circuits II", "Core EEE", 4],
  ["EEE 2201", "Electronics I", "Core EEE", 4],
  ["MATH 2205", "Linear Algebra and Complex Variables", "Math & Science", 5],
  ["EEE 2205", "Electronics II", "Core EEE", 5],
  ["EEE 2301", "Signals and Systems", "Core EEE", 6],
  ["EEE 2401", "Electrical Machines I", "Core EEE", 7],
  ["EEE 3101", "Digital Logic Design", "Core EEE", 7],
  ["EEE 3201", "Electromagnetic Fields and Waves", "Core EEE", 8],
  ["EEE 3301", "Communication Systems", "Core EEE", 9],
  ["EEE 3401", "Power Systems I", "Core EEE", 9],
  ["EEE 3501", "Control Systems", "Core EEE", 10],
  ["EEE 4101", "Digital Signal Processing", "Core EEE", 11],
  ["EEE 4201", "Power Electronics", "Core EEE", 11],
  ["EEE 4000", "Thesis / Project", "Core EEE", 12],
];

export const seedCourses: Course[] = rows.map(([code, title, category, semester]) => ({
  code,
  title,
  category,
  semester,
  yearLevel: Math.ceil(semester / 3) as 1 | 2 | 3 | 4,
}));

// [topic, question text, model answer, key points, marks]
type Topic = [string, string, string, string[], number];
const bank: Record<string, Topic[]> = {
  "EEE 2101": [
    ["Mesh Analysis", "Find the mesh currents in the given three-loop circuit using KVL.", "Assign a clockwise current to each mesh, write KVL around each loop, then solve the simultaneous equations.", ["Assign mesh currents", "Apply KVL", "Solve the linear system"], 10],
    ["Thevenin Equivalent", "Find the Thevenin equivalent seen by load RL and the maximum power it can receive.", "Remove RL, find Vth (open circuit) and Rth (sources off), then RL = Rth gives maximum power Vth^2 / 4Rth.", ["Find Vth", "Find Rth", "Max power at RL = Rth"], 8],
    ["RC Transient Response", "Derive the capacitor voltage of a first-order RC circuit after the switch closes.", "Write the KVL differential equation and solve: v(t) = Vf + (Vi - Vf) e^(-t/RC).", ["Time constant RC", "Initial and final values"], 7],
  ],
  "MATH 1151": [
    ["Limits and Continuity", "Evaluate the given limit and test the function for continuity at x = 2.", "Check that the left limit, right limit and function value agree at the point.", ["One-sided limits", "Continuity conditions"], 8],
    ["Differentiation Rules", "Differentiate y = x^2 sin(x) / (1 + x^2).", "Combine the product and quotient rules, then simplify.", ["Product rule", "Quotient rule"], 6],
    ["Maxima and Minima", "Find the local maxima and minima of f(x) = x^3 - 6x^2 + 9x + 1.", "Solve f'(x) = 0, then use the sign of f''(x) to classify each critical point.", ["Critical points", "Second derivative test"], 8],
  ],
  "PHY 2105": [
    ["Newton's Laws", "A block slides down a rough incline. Find its acceleration.", "Resolve forces along and across the incline: a = g(sin t - mu cos t).", ["Free-body diagram", "Friction force"], 8],
    ["Work-Energy Theorem", "State and prove the work-energy theorem for a constant force.", "Start from W = F d and v^2 = u^2 + 2ad to get W = change in kinetic energy.", ["Statement", "Derivation"], 7],
    ["Simple Harmonic Motion", "Derive the time period of a mass-spring system.", "From F = -kx, m x'' = -kx, so T = 2 pi sqrt(m / k).", ["Restoring force", "Angular frequency"], 7],
  ],
  "CSE 1110": [
    ["Loops and Patterns", "Write a C program to print a right-angled triangle pattern of stars.", "Use a nested for loop: the outer loop counts rows, the inner loop prints that many stars.", ["Nested loops", "Row and column logic"], 10],
    ["Arrays", "Write a program to find the largest element in an array.", "Store the first element as max, scan the rest, and update max when a larger value appears.", ["Traversal", "Comparison"], 8],
    ["Functions and Recursion", "Write a recursive function to compute the factorial of n.", "Base case n <= 1 returns 1, otherwise return n * factorial(n - 1).", ["Base case", "Recursive call"], 7],
  ],
  "EEE 2201": [
    ["PN Junction Diode", "Explain the V-I characteristics of a PN junction diode.", "Forward bias conducts above about 0.7 V (silicon), reverse bias blocks until breakdown.", ["Forward bias", "Reverse bias", "Breakdown"], 8],
    ["BJT Biasing", "Design a voltage-divider bias circuit and find the Q-point.", "Use Thevenin on the divider, write the base-emitter loop, then find IC and VCE.", ["Voltage divider", "Q-point"], 10],
    ["Rectifier Circuits", "Compare half-wave and full-wave rectifiers with waveforms.", "Compare average output, ripple factor and efficiency for each rectifier.", ["Waveforms", "Ripple factor"], 7],
  ],
  "ENG 1011": [
    ["Tenses", "Correct the tense errors in the given sentences.", "Match each verb to its time reference and use the correct auxiliary.", ["Time markers", "Auxiliary verbs"], 8],
    ["Paragraph Writing", "Write a paragraph of about 150 words on the given topic.", "Use a topic sentence, supporting details and a concluding sentence.", ["Topic sentence", "Coherence"], 10],
    ["Reading Comprehension", "Read the passage and answer the questions that follow.", "Answer from the text in complete sentences and refer to the paragraph.", ["Skimming", "Evidence from text"], 10],
  ],
};

// [year, trimester, exam type, indices of topics included]
const plan: Array<[number, Trimester, ExamType, number[]]> = [
  [2023, "Fall", "Final", [0, 1, 2]],
  [2024, "Spring", "Midterm", [0, 1]],
  [2024, "Summer", "Final", [0]],
];

export const seedPapers: QuestionPaper[] = Object.entries(bank).flatMap(([code, topics]) =>
  plan.map(([examYear, trimester, examType, picks]) => ({
    id: `sample-${code.replace(/\s/g, "")}-${examYear}-${trimester}`,
    courseCode: code,
    examYear,
    trimester,
    examType,
    isSample: true,
    questions: picks.map((i) => {
      const [questionType, text, modelAnswer, keyPoints, marks] = topics[i];
      const repetitionCount = plan.filter((p) => p[3].includes(i)).length;
      return {
        id: `sample-${code.replace(/\s/g, "")}-${examYear}-${trimester}-${i}`,
        questionType,
        text,
        marks,
        repetitionCount,
        importanceScore: importanceFromRepetition(repetitionCount),
        modelAnswer,
        keyPoints,
      };
    }),
  })),
);
