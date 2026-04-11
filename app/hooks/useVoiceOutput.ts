import {
  useState,
  useCallback,
  useEffect,
  useRef,
  useSyncExternalStore,
} from "react";

interface UseVoiceOutputReturn {
  speak: (text: string) => Promise<void>;
  stopSpeaking: () => void;
  isSpeaking: boolean;
  isSupported: boolean;
  hasMounted: boolean;
  error: string | null;
  voicesLoaded: boolean;
}

export const useVoiceOutput = (): UseVoiceOutputReturn => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voicesLoaded, setVoicesLoaded] = useState(false);
  const hasMounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const isSupported =
    hasMounted && typeof window !== "undefined" && "speechSynthesis" in window;

  const speakingQueueRef = useRef<string[]>([]);
  const isProcessingRef = useRef(false);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (!isSupported || typeof window === "undefined") {
      return;
    }

    synthRef.current = window.speechSynthesis;

    const warmUp = () => {
      try {
        const utterance = new SpeechSynthesisUtterance("");
        utterance.volume = 0;
        utterance.rate = 1;
        window.speechSynthesis.speak(utterance);
        setTimeout(() => {
          window.speechSynthesis.cancel();
        }, 100);
      } catch {
        // Ignore warm-up errors.
      }
    };

    warmUp();
  }, [isSupported]);

  useEffect(() => {
    if (!isSupported || !hasMounted || !synthRef.current) {
      return;
    }

    const loadVoices = () => {
      try {
        const availableVoices = synthRef.current?.getVoices() ?? [];
        if (availableVoices.length > 0) {
          setVoicesLoaded(true);
        }
      } catch {
        // Ignore transient voice load issues.
      }
    };

    loadVoices();

    if (synthRef.current) {
      synthRef.current.onvoiceschanged = () => {
        loadVoices();
      };
    }

    const interval = setInterval(() => {
      const availableVoices = synthRef.current?.getVoices() ?? [];
      if (availableVoices.length > 0) {
        setVoicesLoaded(true);
        clearInterval(interval);
      }
    }, 100);

    const timeout = setTimeout(() => {
      clearInterval(interval);
      setVoicesLoaded(true);
    }, 3000);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
      if (synthRef.current) {
        synthRef.current.onvoiceschanged = null;
      }
    };
  }, [isSupported, hasMounted]);

  const speakInternal = useCallback((text: string): Promise<void> => {
    return new Promise((resolve) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setError("Speech synthesis not supported in this browser");
        resolve();
        return;
      }

      try {
        // Cancel any ongoing speech
        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "en-US";
        utterance.rate = 0.95; // Slightly slower for better clarity
        utterance.pitch = 1.0;
        utterance.volume = 1.0;

        const availableVoices = window.speechSynthesis.getVoices();
        const preferredVoice =
          availableVoices.find(
            (voice) =>
              voice.name.includes("Google UK English Female") ||
              voice.name.includes("Google US English") ||
              voice.name.includes("Samantha") ||
              voice.name.includes("Microsoft Zira") ||
              (voice.lang === "en-US" && voice.localService === true),
          ) ??
          availableVoices.find((voice) => voice.lang.startsWith("en")) ??
          availableVoices[0];

        if (preferredVoice) {
          utterance.voice = preferredVoice;
        }

        // Store reference to current utterance
        currentUtteranceRef.current = utterance;

        let hasEnded = false;
        let timeoutId: ReturnType<typeof setTimeout> | null = null;

        const cleanup = () => {
          if (timeoutId) {
            clearTimeout(timeoutId);
            timeoutId = null;
          }
          currentUtteranceRef.current = null;
          setIsSpeaking(false);
        };

        utterance.onstart = () => {
          setIsSpeaking(true);
          setError(null);
        };

        utterance.onend = () => {
          if (!hasEnded) {
            hasEnded = true;
            cleanup();
            resolve();
          }
        };

        utterance.onerror = (event) => {
          if (!hasEnded) {
            hasEnded = true;
            // Don't treat interrupted/canceled as errors
            if (event.error !== "interrupted" && event.error !== "canceled") {
              console.warn("Speech error:", event.error);
              setError(`Speech error: ${event.error}`);
            }
            cleanup();
            resolve(); // Resolve anyway to continue flow
          }
        };

        // Calculate dynamic timeout based on text length
        // Average speaking rate: ~150 words per minute = ~2.5 words per second
        // Add 3 seconds buffer
        const wordCount = text.split(/\s+/).length;
        const estimatedDurationSeconds = Math.max(
          5,
          Math.ceil(wordCount / 2.5) + 3,
        );
        const timeoutDuration = estimatedDurationSeconds * 1000;

        console.log(
          `📢 Speaking ${wordCount} words, timeout: ${timeoutDuration}ms`,
        );

        timeoutId = setTimeout(() => {
          if (!hasEnded) {
            console.warn("⚠️ Speech timeout - forcing end");
            hasEnded = true;

            // Try to cancel current speech
            try {
              window.speechSynthesis.cancel();
            } catch (e) {
              // Ignore
            }

            cleanup();
            resolve();
          }
        }, timeoutDuration);

        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.error("Speech synthesis error:", err);
        setError("Failed to initialize speech synthesis");
        setIsSpeaking(false);
        resolve();
      }
    });
  }, []);

  const processQueue = useCallback(async () => {
    if (isProcessingRef.current || speakingQueueRef.current.length === 0) {
      return;
    }

    isProcessingRef.current = true;

    while (speakingQueueRef.current.length > 0) {
      const text = speakingQueueRef.current.shift();
      if (text) {
        await speakInternal(text);
      }
    }

    isProcessingRef.current = false;
  }, [speakInternal]);

  const speak = useCallback(
    async (text: string): Promise<void> => {
      if (!text?.trim()) {
        return;
      }

      speakingQueueRef.current.push(text);

      if (!isProcessingRef.current) {
        await processQueue();
      }
    },
    [processQueue],
  );

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancellation failures.
      }
    }

    // Clear queue
    speakingQueueRef.current = [];
    isProcessingRef.current = false;
    currentUtteranceRef.current = null;
    setIsSpeaking(false);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
    };
  }, []);

  return {
    speak,
    stopSpeaking,
    isSpeaking,
    isSupported,
    hasMounted,
    error,
    voicesLoaded,
  };
};
