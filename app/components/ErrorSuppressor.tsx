"use client";

import { useEffect } from "react";

export default function ErrorSuppressor() {
  useEffect(() => {
    // Store original console.error
    const originalError = console.error;

    // Override console.error
    console.error = function (...args: any[]) {
      const errorMsg = args[0]?.toString() || "";
      const errorObj = args[0];

      // Check for face-api Box.constructor errors
      if (
        errorMsg.includes("Box.constructor") ||
        errorMsg.includes("expected box")
      ) {
        // Silently ignore
        return;
      }

      // Also check error object properties
      if (
        errorObj?.message &&
        (errorObj.message.includes("Box.constructor") ||
          errorObj.message.includes("expected box"))
      ) {
        return;
      }

      originalError.apply(console, args);
    };

    // Handle unhandled rejections
    const unhandledRejectionHandler = (event: PromiseRejectionEvent) => {
      const error = event.reason;
      const errorMsg = error?.message || error?.toString() || "";

      if (
        errorMsg.includes("Box.constructor") ||
        errorMsg.includes("expected box")
      ) {
        event.preventDefault();
        event.stopPropagation();
        console.log("🔇 Suppressed face-api error");
        return false;
      }
    };

    // Handle error events
    const errorHandler = (event: ErrorEvent) => {
      const errorMsg = event.message || event.error?.message || "";

      if (
        errorMsg.includes("Box.constructor") ||
        errorMsg.includes("expected box")
      ) {
        event.preventDefault();
        event.stopPropagation();
        return false;
      }
    };

    window.addEventListener("unhandledrejection", unhandledRejectionHandler);
    window.addEventListener("error", errorHandler);

    return () => {
      window.removeEventListener(
        "unhandledrejection",
        unhandledRejectionHandler,
      );
      window.removeEventListener("error", errorHandler);
      console.error = originalError;
    };
  }, []);

  return null;
}
