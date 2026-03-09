"use client";

import { useEffect } from "react";

export default function AnalyticsTracker() {
  useEffect(() => {
    const trackPageView = async () => {
      try {
        await fetch("/api/analytics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "page_view",
            page: window.location.pathname,
          }),
        });
      } catch {
        // Silent fail
      }
    };

    trackPageView();
  }, []);

  return null;
}
