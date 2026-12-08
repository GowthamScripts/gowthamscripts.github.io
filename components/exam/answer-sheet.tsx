"use client";

import { Check, RotateCcw, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { statusLabel, useExamLive } from "@/components/exam/use-exam-live";
import { useLocalStorage } from "@/lib/hooks/use-local-storage";
import {
  type ExamState,
  type Option,
  answeredCount,
  emptyState,
  options,
  parseState,
  questionCount,
  questionLabel,
  storageKeys,
} from "@/lib/exam/core";

/** The send time of a submission. Called only from event handlers. */
const now = () => Date.now();

const questions = Array.from({ length: questionCount }, (_, index) => index + 1);

function readProgress(raw: string | null): ExamState {
  if (!raw) return emptyState();
  try {
    return parseState(JSON.parse(raw)) ?? emptyState();
  } catch {
    return emptyState();
  }
}

/** The student's answer sheet: every question on one page, each with its own submit button. */
export function AnswerSheet() {
  const [raw, setRaw] = useLocalStorage(storageKeys.progress);
  const progress = readProgress(raw);
  const { status, publish } = useExamLive();
  const headerHeight = useHeaderHeight();

  const save = (next: ExamState) => {
    setRaw(JSON.stringify(next));
    publish(next);
  };

  const submit = (question: number, option: Option) => {
    const previous = progress.answers[question];
    save({
      answers: { ...progress.answers, [question]: option },
      last: { question, option, changed: previous !== undefined && previous !== option },
      current: question,
      // Any new answer reopens a finished sheet.
      finished: false,
      at: now(),
    });
  };

  const answered = answeredCount(progress.answers);

  const finish = () => {
    const missing = questionCount - answered;
    if (
      missing > 0 &&
      !window.confirm(
        `${missing} question${missing === 1 ? " is" : "s are"} not answered. Finish anyway?`,
      )
    ) {
      return;
    }
    save({ ...progress, finished: true, at: now() });
  };

  const startAgain = () => {
    if (!window.confirm("Clear every answer and start again?")) return;
    save(emptyState());
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div
        className="sticky z-10 border-b bg-background/95 py-3 backdrop-blur"
        style={{ top: headerHeight }}
      >
        <div className="flex items-center justify-between gap-4 text-sm">
          <p className="font-medium">
            {answered} / {questionCount} answered
          </p>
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
        </div>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Answered"
          aria-valuemin={0}
          aria-valuemax={questionCount}
          aria-valuenow={answered}
        >
          <div
            className="h-full rounded-full bg-primary transition-[width]"
            style={{ width: `${(answered / questionCount) * 100}%` }}
          />
        </div>
      </div>

      <ol className="mt-6 space-y-4">
        {questions.map((question) => (
          <QuestionRow
            key={question}
            question={question}
            saved={progress.answers[question]}
            onSubmit={submit}
          />
        ))}
      </ol>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="lg" className="h-11 px-4" onClick={startAgain}>
          <RotateCcw aria-hidden />
          Start again
        </Button>
        {progress.finished ? (
          <p className="flex items-center gap-2 font-medium text-success">
            <Check className="size-5" aria-hidden />
            Finished — you can still change any answer
          </p>
        ) : (
          <Button size="lg" className="h-11 px-5" onClick={finish}>
            Finish
            <Check aria-hidden />
          </Button>
        )}
      </div>
    </div>
  );
}

/** The site header's current height, so the progress bar can sit right under it. */
function useHeaderHeight() {
  const [height, setHeight] = useState(57);
  useEffect(() => {
    const header = document.querySelector("header");
    if (!header) return;
    const observer = new ResizeObserver(() => setHeight(header.getBoundingClientRect().height));
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  return height;
}

function QuestionRow({
  question,
  saved,
  onSubmit,
}: {
  question: number;
  saved: Option | undefined;
  onSubmit: (question: number, option: Option) => void;
}) {
  // A choice not yet submitted. Cleared on submit, so the row then shows the saved answer.
  const [draft, setDraft] = useState<Option | undefined>();
  const choice = draft ?? saved;
  const pending = draft !== undefined && draft !== saved;
  const label = questionLabel(question);

  return (
    <li>
      <form
        className={`flex items-center gap-3 rounded-2xl border-2 bg-card p-3 shadow-sm transition-colors sm:gap-4 sm:p-4 ${
          pending ? "border-primary/60" : saved ? "border-success/40" : "border-border"
        }`}
        onSubmit={(event) => {
          event.preventDefault();
          if (!draft) return;
          onSubmit(question, draft);
          setDraft(undefined);
        }}
      >
        <div
          role="radiogroup"
          aria-label={`Question ${label}`}
          className="flex min-w-0 flex-1 items-center gap-3"
        >
          <span aria-hidden className="w-10 shrink-0 text-center text-2xl font-bold tabular-nums">
            {label}
          </span>
          <div className="grid flex-1 grid-cols-4 gap-2">
            {options.map((option) => (
              <label
                key={option}
                className="flex h-11 cursor-pointer items-center justify-center rounded-lg border-2 text-lg font-semibold transition-colors hover:border-primary/50 has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
              >
                <input
                  type="radio"
                  name={`q${question}`}
                  value={option}
                  checked={choice === option}
                  onChange={() => setDraft(option)}
                  className="sr-only"
                />
                {option}
              </label>
            ))}
          </div>
        </div>
        <Button
          type="submit"
          size="icon-lg"
          className="size-11"
          variant={pending ? "default" : "outline"}
          disabled={!pending}
          aria-label={
            saved && !pending ? `Question ${label} submitted` : `Submit question ${label}`
          }
        >
          {saved && !pending ? (
            <Check className="text-success" aria-hidden />
          ) : (
            <Send aria-hidden />
          )}
        </Button>
      </form>
    </li>
  );
}
