// @vitest-environment jsdom
import { cleanup, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PushOptInPanel } from "@/components/PushOptInPanel";

describe("PushOptInPanel", () => {
  beforeEach(() => {
    // Mock Notification and serviceWorker
    vi.stubGlobal("Notification", {
      permission: "default",
      requestPermission: vi.fn().mockResolvedValue("granted"),
    });
    Object.defineProperty(navigator, "serviceWorker", {
      value: {
        ready: Promise.resolve({
          showNotification: vi.fn().mockResolvedValue(undefined),
        }),
      },
      configurable: true,
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders opt-in button when supported and permission is default", () => {
    render(<PushOptInPanel />);
    expect(screen.getByRole("button", { name: /enable push notifications/i })).toBeTruthy();
  });

  it("requests permission on explicit opt-in click", async () => {
    render(<PushOptInPanel />);
    const button = screen.getByRole("button", { name: /enable push notifications/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(Notification.requestPermission).toHaveBeenCalled();
    });
    expect(await screen.findByText(/push notifications are active/i)).toBeTruthy();
  });
});
