/**
 * Temporary exam feature: a one-student answer sheet (/exam) watched live from /exam/live.
 * Pure helpers, shared by both pages and the tests. Delete lib/exam, app/exam and
 * components/exam to remove the feature.
 */

export const questionCount = 40;
export const options = ["A", "B", "C", "D"] as const;
export type Option = (typeof options)[number];

/** Question number → chosen option. Keys are 1..40. */
export type Answers = Partial<Record<number, Option>>;

/** What the student page publishes after every Submit & Next. The latest one is the whole state. */
export type ExamState = {
  answers: Answers;
  /** The answer just submitted; null for an empty (reset) state. */
  last: { question: number; option: Option; changed: boolean } | null;
  /** The question answered last. */
  current: number;
  finished: boolean;
  at: number;
};

export const emptyState = (): ExamState => ({
  answers: {},
  last: null,
  current: 1,
  finished: false,
  at: Date.now(),
});

export const questionLabel = (question: number) => `${question}`;

export const isOption = (value: unknown): value is Option =>
  typeof value === "string" && (options as readonly string[]).includes(value);

export function answeredCount(answers: Answers): number {
  return Object.values(answers).filter(isOption).length;
}

/**
 * The tab-title prefix, disguised as an unread count: the question, then the answer as a digit
 * (A=1, B=2, C=3, D=4). "(121)" is question 12 = A, "(404)" is question 40 = D, "(0)" means finished.
 * Null before the first answer.
 */
export function tabCode(state: ExamState | null): string | null {
  if (!state) return null;
  if (state.finished) return "(0)";
  if (!state.last) return null;
  return `(${state.last.question}${options.indexOf(state.last.option) + 1})`;
}

/** Checks a message from the channel before it is trusted. */
export function parseState(data: unknown): ExamState | null {
  if (typeof data !== "object" || data === null) return null;
  const value = data as Partial<ExamState>;
  if (typeof value.answers !== "object" || value.answers === null) return null;
  const answers: Answers = {};
  for (const [question, option] of Object.entries(value.answers)) {
    const number = Number(question);
    if (Number.isInteger(number) && number >= 1 && number <= questionCount && isOption(option)) {
      answers[number] = option;
    }
  }
  const last =
    value.last &&
    Number.isInteger(value.last.question) &&
    value.last.question >= 1 &&
    value.last.question <= questionCount &&
    isOption(value.last.option)
      ? { question: value.last.question, option: value.last.option, changed: !!value.last.changed }
      : null;
  return {
    answers,
    last,
    current: Number.isInteger(value.current) ? Number(value.current) : 1,
    finished: value.finished === true,
    at: typeof value.at === "number" ? value.at : Date.now(),
  };
}

/** localStorage keys. */
export const storageKeys = {
  /** The student's own progress, so a refresh keeps their place. */
  progress: "exam:progress",
  /** "on" once /exam/live has been opened in this browser: the tab title then follows the exam on every page. */
  watch: "exam:watch",
} as const;
