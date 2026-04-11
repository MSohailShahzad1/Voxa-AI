import { useState, useRef, useCallback, useEffect, useSyncExternalStore } from "react";

interface UseVoiceInputReturn {
  isListening: boolean;
  liveTranscript: string;
  finalTranscript: string;
  startListening: () => Promise<void>;
  stopListening: () => void;
  resetTranscript: () => void;
  error: string | null;
  isSupported: boolean;
  hasMounted: boolean;
}

type SpeechRecognitionConstructor = {
  new (): SpeechRecognition;
};

const getSpeechRecognitionConstructor = (): SpeechRecognitionConstructor | null => {
  if (typeof window === "undefined") {
    return null;
  }

  return (
    window.SpeechRecognition ??
    window.webkitSpeechRecognition ??
    null
  );
};

export const useVoiceInput = (
  onFinalTranscript?: (text: string) => void,
): UseVoiceInputReturn => {
  const [isListening, setIsListening] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [finalTranscript, setFinalTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const hasMounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const isSupported = hasMounted && getSpeechRecognitionConstructor() !== null;

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const pauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finalTranscriptRef = useRef("");
  const isStoppingRef = useRef(false);
  const isStartingRef = useRef(false);

  const cleanup = useCallback(() => {
    if (pauseTimerRef.current) {
      clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
  }, []);

  const stopListening = useCallback(() => {
    isStoppingRef.current = true;
    isStartingRef.current = false;
    cleanup();

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore browser stop race conditions.
      }
      recognitionRef.current = null;
    }

    setIsListening(false);
  }, [cleanup]);

  const startListening = useCallback(async () => {
    if (isStartingRef.current) {
      return;
    }

    if (recognitionRef.current && isListening) {
      return;
    }

    if (!isSupported) {
      setError("Speech recognition not supported");
      isStartingRef.current = false;
      return;
    }

    const SpeechRecognition = getSpeechRecognitionConstructor();
    if (!SpeechRecognition) {
      setError("Speech recognition not supported");
      isStartingRef.current = false;
      return;
    }

    isStartingRef.current = true;

    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });

      if (recognitionRef.current) {
        isStoppingRef.current = true;
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore stop errors during restart.
        }
        recognitionRef.current = null;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }

      isStoppingRef.current = false;

      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        setError(null);
        isStartingRef.current = false;
      };

      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        if (event.error === "not-allowed") {
          setError("Microphone access denied.");
          setIsListening(false);
          isStartingRef.current = false;
        } else if (event.error === "network") {
          setError("Network error. Check your connection.");
        }
      };

      recognition.onend = () => {
        if (!isStoppingRef.current && recognitionRef.current === recognition) {
          setTimeout(() => {
            if (!isStoppingRef.current && recognitionRef.current === recognition) {
              try {
                recognition.start();
              } catch {
                setIsListening(false);
                isStartingRef.current = false;
              }
            }
          }, 100);
        } else {
          setIsListening(false);
          isStartingRef.current = false;
        }
      };

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let interimTranscript = "";
        let newFinalTranscript = "";

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const transcript = event.results[i][0].transcript;

          if (event.results[i].isFinal) {
            newFinalTranscript += `${transcript} `;
          } else {
            interimTranscript += transcript;
          }
        }

        if (newFinalTranscript) {
          finalTranscriptRef.current += newFinalTranscript;
          setFinalTranscript(finalTranscriptRef.current);
        }

        const fullLiveTranscript = finalTranscriptRef.current + interimTranscript;
        setLiveTranscript(fullLiveTranscript);

        cleanup();

        if (fullLiveTranscript.trim()) {
          pauseTimerRef.current = setTimeout(() => {
            if (finalTranscriptRef.current.trim() && onFinalTranscript) {
              const completeAnswer = finalTranscriptRef.current.trim();

              stopListening();
              onFinalTranscript(completeAnswer);

              finalTranscriptRef.current = "";
              setFinalTranscript("");
              setLiveTranscript("");
            }
          }, 1500);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setError("Failed to start speech recognition");
      isStartingRef.current = false;
    }
  }, [isListening, isSupported, onFinalTranscript, cleanup, stopListening]);

  const resetTranscript = useCallback(() => {
    finalTranscriptRef.current = "";
    setLiveTranscript("");
    setFinalTranscript("");
    cleanup();
  }, [cleanup]);

  useEffect(() => {
    return () => {
      isStoppingRef.current = true;
      isStartingRef.current = false;
      cleanup();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore browser teardown errors.
        }
      }
    };
  }, [cleanup]);

  return {
    isListening,
    liveTranscript,
    finalTranscript,
    startListening,
    stopListening,
    resetTranscript,
    error,
    isSupported,
    hasMounted,
  };
};
