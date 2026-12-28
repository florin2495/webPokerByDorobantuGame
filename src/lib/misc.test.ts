import { describe, expect, it } from "vitest";
import { checkFeedback } from "./feedback";
import { waitingWorkerAction } from "./pwa";

describe("waiting service worker", () => {
  it("takes over quietly when the page already runs its version, else the reload button is offered", () => {
    expect(waitingWorkerAction("0.1.7", "0.1.7")).toBe("activate");
    expect(waitingWorkerAction("0.1.7", "0.1.8")).toBe("offer");
    // No answer (a worker from before GET_VERSION): the reload is offered, as before.
    expect(waitingWorkerAction("0.1.7", null)).toBe("offer");
  });
});

describe("checkFeedback", () => {
  it("accepts 1-1000 characters, trimmed", () => {
    expect(checkFeedback({ message: "  merge bine  " })).toEqual({ ok: true, skip: false, message: "merge bine" });
    expect(checkFeedback({ message: "x".repeat(1000) }).ok).toBe(true);
  });

  it("rejects empty, too long or missing messages", () => {
    for (const body of [{ message: "   " }, { message: "x".repeat(1001) }, {}, null, "text"]) expect(checkFeedback(body).ok).toBe(false);
  });

  it("silently drops honeypot posts", () => {
    expect(checkFeedback({ message: "spam", website: "http://x" })).toEqual({ ok: true, skip: true, message: "" });
  });
});
