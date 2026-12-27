"use client";

import { useState } from "react";

export function WhatsAppDemoTest() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);

  async function sendTest() {
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/whatsapp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "test_template" }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "WhatsApp send failed.");
      setFailed(false);
      setNotice(`Meta accepted the test message (${result.status}). Check your WhatsApp.`);
    } catch (error) {
      setFailed(true);
      setNotice(error instanceof Error ? error.message : "WhatsApp send failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-5">
      <button type="button" className="button button-primary" disabled={busy} onClick={sendTest}>
        {busy ? "Sending…" : "Send WhatsApp test to registered number"}
      </button>
      {notice && <p role="status" className={failed ? "form-error" : "page-subtitle"}>{notice}</p>}
    </div>
  );
}
