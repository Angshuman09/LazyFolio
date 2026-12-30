"use client";

import { useEffect, useRef, useState } from "react";
import type { ClipboardEvent, KeyboardEvent, MouseEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AlertCircle, X } from "lucide-react";

type TagItem = {
  /** Original index inside the react-hook-form `skills` field array */
  index: number;
  /** Stable key for list animations */
  id: string;
  value: string;
  isenable: boolean;
};

type SkillTagInputProps = {
  items: TagItem[];
  onAdd: (value: string) => void;
  onRemove: (index: number) => void;
  onToggle: (index: number) => void;
};

const MAX_SKILL_LENGTH = 80;

export function SkillTagInput({ items, onAdd, onRemove, onToggle }: SkillTagInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const errorTimerRef = useRef<number | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    return () => {
      if (errorTimerRef.current) window.clearTimeout(errorTimerRef.current);
    };
  }, []);

  const flashError = (message: string) => {
    setError(message);
    if (errorTimerRef.current) window.clearTimeout(errorTimerRef.current);
    errorTimerRef.current = window.setTimeout(() => setError(null), 3000);
  };

  const tryAdd = (raw: string, seen: Set<string>) => {
    const value = raw.trim();
    if (!value) return;

    if (value.length > MAX_SKILL_LENGTH) {
      flashError(`Keep skills to ${MAX_SKILL_LENGTH} characters or fewer.`);
      return;
    }

    const key = value.toLowerCase();
    if (seen.has(key)) {
      flashError(`"${value}" is already in your list.`);
      return;
    }

    seen.add(key);
    onAdd(value);
  };

  const commitDraft = () => {
    const value = draft;
    setDraft("");
    if (value.trim()) {
      tryAdd(value, new Set(items.map((item) => item.value.toLowerCase())));
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      commitDraft();
      return;
    }

    if (event.key === "Backspace" && draft === "" && items.length > 0) {
      event.preventDefault();
      onRemove(items[items.length - 1].index);
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const text = event.clipboardData.getData("text");
    if (!/[\n,]/.test(text)) return;

    event.preventDefault();
    const seen = new Set(items.map((item) => item.value.toLowerCase()));
    text.split(/[\n,]+/).forEach((part) => {
      if (part.trim()) tryAdd(part, seen);
    });
    setDraft("");
  };

  const handleContainerMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
    inputRef.current?.focus();
  };

  return (
    <div className="w-full">
      <div
        onMouseDown={handleContainerMouseDown}
        className="min-h-12 w-full cursor-text rounded-xl border border-(--lf-border) bg-(--lf-bg) p-2 transition-colors duration-150 focus-within:border-(--lf-accent-text)"
      >
        <div className="relative flex flex-wrap items-center gap-1">
          <AnimatePresence initial={false}>
            {items.map((item) => (
              <motion.div
                key={item.id}
                layout={!reduceMotion}
                initial={reduceMotion ? false : { opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className={`relative isolate flex h-8 w-fit origin-left items-center gap-1 rounded-full ps-3 pe-1 transition-opacity duration-150 ${
                  item.isenable ? "" : "opacity-55"
                }`}
              >
                <span aria-hidden="true" className="absolute inset-0 -z-10 rounded-full bg-(--lf-ink)/10" />
                <button
                  type="button"
                  onClick={() => onToggle(item.index)}
                  aria-pressed={item.isenable}
                  title={
                    item.isenable
                      ? `Hide "${item.value}" from your profile`
                      : `Show "${item.value}" on your profile`
                  }
                  className="flex h-full cursor-pointer items-center rounded-full font-mono text-[0.85rem] font-medium whitespace-nowrap text-(--lf-ink) outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-(--lf-accent)/40"
                >
                  <span className={item.isenable ? "" : "line-through decoration-(--lf-muted)"}>
                    {item.value}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(item.index)}
                  aria-label={`Remove ${item.value}`}
                  className="inline-flex size-[26px] shrink-0 cursor-pointer items-center justify-center rounded-full text-(--lf-muted) opacity-60 transition-all duration-150 hover:bg-(--lf-ink)/10 hover:opacity-100 focus-visible:ring-2 focus-visible:ring-(--lf-accent)/40"
                >
                  <X size={14} strokeWidth={2.5} />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>

          <input
            ref={inputRef}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              if (error) setError(null);
            }}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            onBlur={() => {
              if (draft.trim()) commitDraft();
            }}
            placeholder={
              items.length === 0 ? "Add your first skill, e.g. TypeScript" : "Add a skill…"
            }
            aria-label="Add a skill"
            enterKeyHint="done"
            autoComplete="off"
            spellCheck={false}
            className="h-8 min-w-24 flex-1 bg-transparent px-2 font-mono text-[0.9rem] text-(--lf-ink) outline-none placeholder:text-(--lf-muted)"
          />
        </div>
      </div>

      <div className="mt-2 min-h-[1.15rem] text-[0.78rem] leading-4.5">
        <AnimatePresence initial={false} mode="wait">
          {error ? (
            <motion.p
              key="error"
              initial={{ opacity: 0, y: -3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="flex items-center gap-1.5 font-medium text-[#b91c1c] dark:text-[#f87171]"
              role="alert"
            >
              <AlertCircle size={14} className="shrink-0" />
              {error}
            </motion.p>
          ) : (
            <motion.p
              key="hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="text-(--lf-muted)"
            >
              Type a skill and press{" "}
              <kbd className="mx-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded border border-(--lf-border) bg-(--lf-surface) px-1.5 font-mono text-[0.7rem] font-medium text-(--lf-ink)">
                ,
              </kbd>{" "}
              or{" "}
              <kbd className="mx-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded border border-(--lf-border) bg-(--lf-surface) px-1.5 font-mono text-[0.7rem] font-medium text-(--lf-ink)">
                Enter
              </kbd>{" "}
              to add it and click a tag to hide it from your profile.
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
