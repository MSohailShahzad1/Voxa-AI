// Suppress face-api Box.constructor errors during cleanup
export function suppressFaceApiErrors() {
  if (typeof window === "undefined") return;

  // Suppress console.error for face-api cleanup errors
  const originalError = window.console.error;
  window.console.error = (...args: any[]) => {
    const errorMsg = args[0]?.toString() || "";
    if (
      errorMsg.includes("Box.constructor") ||
      errorMsg.includes("expected box")
    ) {
      // Silently ignore face-api cleanup errors
      return;
    }
    originalError.apply(window.console, args);
  };

  // Suppress unhandled rejection for the same error
  window.addEventListener("unhandledrejection", (event) => {
    const errorMsg = event.reason?.message || event.reason?.toString() || "";
    if (
      errorMsg.includes("Box.constructor") ||
      errorMsg.includes("expected box")
    ) {
      event.preventDefault();
      console.log("🔇 Suppressed face-api cleanup rejection");
    }
  });
}
