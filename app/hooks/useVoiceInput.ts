import { useState, useRef, useCallback, useEffect } from "react";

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

export const useVoiceInput = (
  onFinalTranscript?: (text: string) => void,
): UseVoiceInputReturn => {
  const [hasMounted, setHasMounted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [finalTranscript, setFinalTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(false);

  const recognitionRef = useRef<any>(null);
  const pauseTimerRef = useRef<NodeJS.Timeout | null>(null);
  const finalTranscriptRef = useRef<string>("");
  const isStoppingRef = useRef(false);
  const isStartingRef = useRef(false);

  useEffect(() => {
    setHasMounted(true);
    setIsSupported(
      typeof window !== "undefined" &&
        ("SpeechRecognition" in window || "webkitSpeechRecognition" in window),
    );
  }, []);

  const cleanup = useCallback(() => {
    if (pauseTimerRef.current) {
      clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
  }, []);

  const startListening = useCallback(async () => {
    if (isStartingRef.current) return;
    if (recognitionRef.current && isListening) return;

    isStartingRef.current = true;

    if (!isSupported) {
      setError("Speech recognition not supported");
      isStartingRef.current = false;
      return;
    }

    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });

      if (recognitionRef.current) {
        isStoppingRef.current = true;
        try {
          recognitionRef.current.stop();
        } catch (e) {}
        recognitionRef.current = null;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }

      isStoppingRef.current = false;

      const SpeechRecognition =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();

      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      recognition.onstart = () => {
        setIsListening(true);
        setError(null);
        isStartingRef.current = false;
      };

      recognition.onerror = (event: any) => {
        if (event.error === "not-allowed") {
          setError("Microphone access denied.");
          setIsListening(false);
        } else if (event.error === "no-speech") {
          // Ignore
        }
      };

      recognition.onend = () => {
        if (!isStoppingRef.current && recognitionRef.current === recognition) {
          setTimeout(() => {
            if (
              !isStoppingRef.current &&
              recognitionRef.current === recognition
            ) {
              try {
                recognition.start();
              } catch (e) {
                setIsListening(false);
              }
            }
          }, 100);
        } else {
          setIsListening(false);
        }
      };

      recognition.onresult = (event: any) => {
        let interim = "";
        let newFinal = "";

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            newFinal += transcript + " ";
          } else {
            interim += transcript;
          }
        }

        if (newFinal) {
          finalTranscriptRef.current += newFinal;
          setFinalTranscript(finalTranscriptRef.current);
        }

        const fullLive = finalTranscriptRef.current + interim;
        setLiveTranscript(fullLive);
        cleanup();

        if (fullLive.trim()) {
          pauseTimerRef.current = setTimeout(() => {
            if (finalTranscriptRef.current.trim() && onFinalTranscript) {
              const complete = finalTranscriptRef.current.trim();
              stopListening();
              onFinalTranscript(complete);
              finalTranscriptRef.current = "";
              setFinalTranscript("");
              setLiveTranscript("");
            }
          }, 1500);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      setError("Failed to start speech recognition");
      isStartingRef.current = false;
    }
  }, [isSupported, isListening, onFinalTranscript, cleanup]);

  const stopListening = useCallback(() => {
    isStoppingRef.current = true;
    isStartingRef.current = false;
    cleanup();

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
      recognitionRef.current = null;
    }

    setIsListening(false);
  }, [cleanup]);

  const resetTranscript = useCallback(() => {
    finalTranscriptRef.current = "";
    setLiveTranscript("");
    setFinalTranscript("");
    cleanup();
  }, [cleanup]);

  useEffect(() => {
    return () => {
      isStoppingRef.current = true;
      cleanup();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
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
