"use client";

import { RotateCcw } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { statusLabel, useExamLive } from "@/components/exam/use-exam-live";
import {
  answeredCount,
  emptyState,
  questionCount,
  questionLabel,
  storageKeys,
} from "@/lib/exam/core";

const questions = Array.from({ length: questionCount }, (_, index) => index + 1);

/** The teacher's view: every answer as it arrives. */
export function LiveBoard() {
  const { state, status, publish } = useExamLive();

  useEffect(() => {
    // Opening this page once turns the tab-title count on for every page of the site, in this browser.
    try {
      window.localStorage.setItem(storageKeys.watch, "on");
    } catch {
      // Blocked storage: the count still shows on this page.
    }
  }, []);

  const answers = state?.answers ?? {};
  const answered = answeredCount(answers);
  const latest = state?.last?.question;

  const reset = () => {
    if (!window.confirm("Clear the live answers? The student's own page keeps its copy.")) return;
    publish(emptyState());
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <p className="flex items-center gap-2 text-muted-foreground" role="status">
          <span
            aria-hidden
            className={`size-2 rounded-full ${
              status === "connected"
                ? "bg-success"
                : status === "off"
                  ? "bg-muted-foreground"
                  : "bg-warning"
            }`}
          />
          {statusLabel[status]}
        </p>
        <p className="font-medium">
          {state?.finished
            ? "Finished"
            : state?.last
              ? "In progress"
              : "Waiting for the first answer"}
        </p>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-3">
        <div className="rounded-xl border bg-card p-4">
          <dt className="text-sm text-muted-foreground">Answered</dt>
          <dd className="mt-1 text-2xl font-semibold">
            {answered} / {questionCount}
          </dd>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <dt className="text-sm text-muted-foreground">Latest</dt>
          <dd className="mt-1 text-2xl font-semibold">
            {state?.last ? `${state.last.question}-${state.last.option}` : "—"}
            {state?.last?.changed && (
              <span className="ml-2 text-sm font-normal text-muted-foreground">changed</span>
            )}
          </dd>
        </div>
      </dl>

      <ol
        className="mt-8 grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-10"
        aria-label="Answers"
      >
        {questions.map((question) => (
          <li
            key={question}
            className={`rounded-lg border-2 p-2 text-center transition-colors ${
              question === latest ? "border-primary ring-3 ring-primary/40" : "border-border"
            }`}
          >
            <span className="block text-xs text-muted-foreground">{questionLabel(question)}</span>
            <span className="block text-xl font-semibold">{answers[question] ?? "·"}</span>
          </li>
        ))}
      </ol>

      <Button variant="outline" className="mt-10" onClick={reset} disabled={status === "off"}>
        <RotateCcw aria-hidden />
        Clear live answers
      </Button>
    </div>
  );
}
