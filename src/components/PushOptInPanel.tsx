"use client";

import { useState, useEffect } from "react";
import { useI18n } from "@/i18n/provider";
import { Panel, Notice, LoadingButton } from "@/components/ui";
import type { ApiMandate } from "@/lib/api";
import type { TokenMeta } from "@/lib/format";
import { formatAmount } from "@/lib/format";

export interface PushOptInPanelProps {
  mandates?: ApiMandate[] | null;
  tokenMeta?: TokenMeta;
}

export function PushOptInPanel({ mandates = [], tokenMeta }: PushOptInPanelProps) {
  const { t: tr } = useI18n();
  const [supported, setSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator) {
      setSupported(true);
      setPermission(Notification.permission);
    }
  }, []);

  if (!supported) {
    return null;
  }

  async function handleOptIn() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result === "granted") {
        setNotice("Push notifications enabled successfully. You will receive reminders 24 hours before charges.");
        try {
          const registration = await navigator.serviceWorker.ready;
          if (registration && typeof registration.showNotification === "function") {
            const sampleMandate = mandates?.find((m) => m.status === "Active");
            const amountStr = sampleMandate && tokenMeta ? formatAmount(sampleMandate.amount, tokenMeta) : "upcoming charge";
            const planName = sampleMandate ? `Mandate #${sampleMandate.id}` : "Subscription";
            await registration.showNotification("Payflow Charge Reminder", {
              body: `Upcoming ${planName}: ${amountStr} due in 24 hours.`,
              icon: "/favicon.ico",
              data: { url: "#fund-vault" },
            });
          }
        } catch {
          // Ignore test notification display failure
        }
      } else if (result === "denied") {
        setError("Notification permission was denied. Please update your browser settings to enable reminders.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title={tr("Browser Push Notifications")}>
      <div className="space-y-3">
        <p className="text-sm text-muted">
          {tr("Opt into browser push notifications to receive a reminder 24 hours before an upcoming charge, including plan details, amount, and a quick link to fund your vault.")}
        </p>

        {notice && <Notice status="ok">{notice}</Notice>}
        {error && <Notice status="error">{error}</Notice>}

        {permission === "granted" ? (
          <div className="flex items-center gap-2 text-sm font-medium text-ok">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            <span>{tr("Push notifications are active (reminders enabled 24 hours before charges).")}</span>
          </div>
        ) : (
          <LoadingButton
            busy={busy}
            onClick={handleOptIn}
            className="btn-primary"
          >
            {tr("Enable push notifications")}
          </LoadingButton>
        )}
      </div>
    </Panel>
  );
}
