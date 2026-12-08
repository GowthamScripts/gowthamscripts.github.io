import { describe, expect, it } from "vitest";
import { emptyState, parseState, tabCode } from "@/lib/exam/core";

describe("exam", () => {
  it("disguises the latest answer as an unread count", () => {
    const state = { ...emptyState(), last: { question: 12, option: "A" as const, changed: false } };
    expect(tabCode(state)).toBe("(121)");
    expect(tabCode({ ...state, last: { question: 40, option: "D", changed: false } })).toBe(
      "(404)",
    );
    expect(tabCode({ ...state, finished: true })).toBe("(0)");
    expect(tabCode(emptyState())).toBeNull();
    expect(tabCode(null)).toBeNull();
  });

  it("drops invalid answers from a message", () => {
    const state = parseState({ answers: { 1: "A", 2: "E", 61: "B", x: "C" }, current: 2 });
    expect(state?.answers).toEqual({ 1: "A" });
    expect(parseState("nope")).toBeNull();
  });
});
