"use client";

import { useState, type FormEvent } from "react";
import { BASE_PATH } from "@/lib/pwa";
import { btnPrimary, Modal } from "./ui";
import { useT } from "./useT";

type Problem = "failed" | "offline" | "length" | "notSetUp";

export function Feedback({ onClose }: { onClose: () => void }) {
  const t = useT();
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [sent, setSent] = useState(false);
  const problemText = { failed: t.feedbackFailed, offline: t.feedbackOffline, length: t.feedbackLength, notSetUp: t.feedbackNotSetUp };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      const res = await fetch(`${BASE_PATH}/api/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, website }),
      });
      if (res.ok) setSent(true);
      else setProblem(res.status === 400 ? "length" : res.status === 503 ? "notSetUp" : "failed");
    } catch {
      setProblem("offline");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={`💬 ${t.feedback}`} onClose={onClose} testId="feedback">
      {sent ? (
        <p role="status" className="py-4 text-center font-semibold">
          {t.feedbackSent}
        </p>
      ) : (
        <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-2">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={1000}
            rows={4}
            required
            aria-label={t.feedbackLabel}
            placeholder={t.feedbackPlaceholder}
            className="rounded-lg border border-zinc-300 bg-white p-2 text-base"
          />
          <input
            type="text"
            name="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
          />
          {problem && (
            <p role="alert" className="text-sm font-semibold text-red-700">
              {problemText[problem]}
            </p>
          )}
          <button type="submit" className={btnPrimary} disabled={busy || message.trim().length === 0}>
            {busy ? t.feedbackSending : t.feedbackSend}
          </button>
        </form>
      )}
    </Modal>
  );
}
