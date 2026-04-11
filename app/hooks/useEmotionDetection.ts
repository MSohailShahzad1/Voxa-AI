import { useState, useRef, useEffect, useCallback } from "react";

// Dynamic import to avoid SSR issues
let faceapi: any = null;

interface EmotionData {
  confidence: number;
  nervousness: number;
  expressions: {
    neutral: number;
    happy: number;
    sad: number;
    angry: number;
    fearful: number;
    disgusted: number;
    surprised: number;
  };
  timestamp: number;
}

interface UseEmotionDetectionReturn {
  isModelLoaded: boolean;
  isDetecting: boolean;
  emotionData: EmotionData | null;
  startDetection: (videoElement: HTMLVideoElement) => Promise<void>;
  stopDetection: () => void;
  error: string | null;
}

export const useEmotionDetection = (): UseEmotionDetectionReturn => {
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [emotionData, setEmotionData] = useState<EmotionData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const detectionIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const isActiveRef = useRef(false);
  const modelsLoadedRef = useRef(false);
  const detectionIdRef = useRef(0);
  const isProcessingRef = useRef(false);

  // Load models on mount
  useEffect(() => {
    const loadModels = async () => {
      try {
        faceapi = await import("face-api.js");

        console.log("📦 Loading face-api models...");
        const MODEL_URL = "/models";

        await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
        await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL);

        modelsLoadedRef.current = true;
        setIsModelLoaded(true);
        console.log("✅ Face-API models loaded");
      } catch (err) {
        console.error("❌ Failed to load models:", err);
        setError(`Failed to load models: ${err}`);
      }
    };

    loadModels();
  }, []);

  const detectEmotions = useCallback(async (detectionId: number) => {
    // IMMEDIATE EXIT if detection is not active or ID mismatch
    if (!isActiveRef.current || detectionId !== detectionIdRef.current) {
      return;
    }

    if (!modelsLoadedRef.current || !faceapi) {
      return;
    }

    if (isProcessingRef.current) {
      return;
    }

    const video = videoRef.current;

    // CRITICAL: Check if video is still valid
    if (!video) {
      return;
    }

    // Check if video element is still in DOM and has valid dimensions
    if (!document.body.contains(video)) {
      return;
    }

    if (video.readyState < 2) {
      return;
    }

    if (video.videoWidth === 0 || video.videoHeight === 0) {
      return;
    }

    if (video.paused || video.ended) {
      return;
    }

    isProcessingRef.current = true;

    try {
      // Check again before async operation
      if (!isActiveRef.current || detectionId !== detectionIdRef.current) {
        isProcessingRef.current = false;
        return;
      }

      // WRAP the face-api call in its own try-catch to suppress internal errors
      let detection = null;
      try {
        detection = await faceapi
          .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions())
          .withFaceExpressions();
      } catch (faceApiError: any) {
        // Suppress the Box.constructor error - it happens during cleanup
        const errorMsg = faceApiError?.message || "";
        if (
          errorMsg.includes("Box.constructor") ||
          errorMsg.includes("expected box")
        ) {
          // This is expected during cleanup - silently ignore
          console.log("🔇 Suppressed face-api cleanup error");
        } else if (
          isActiveRef.current &&
          detectionId === detectionIdRef.current
        ) {
          // Only log other errors if we're still active
          console.warn("Face-API error:", errorMsg);
        }
        isProcessingRef.current = false;
        return;
      }

      // Check AGAIN after async operation
      if (!isActiveRef.current || detectionId !== detectionIdRef.current) {
        isProcessingRef.current = false;
        return;
      }

      if (detection && detection.expressions) {
        const expressions = detection.expressions;

        const confidence = Math.min(
          1,
          Math.max(
            0,
            expressions.happy * 0.5 +
              expressions.neutral * 0.4 -
              expressions.fearful * 0.3 -
              expressions.sad * 0.2 +
              0.3,
          ),
        );

        const nervousness = Math.min(
          1,
          Math.max(
            0,
            expressions.fearful * 0.5 +
              expressions.sad * 0.3 +
              expressions.angry * 0.2,
          ),
        );

        const newEmotionData = {
          confidence: Math.round(confidence * 100) / 100,
          nervousness: Math.round(nervousness * 100) / 100,
          expressions: {
            neutral: Math.round(expressions.neutral * 100) / 100,
            happy: Math.round(expressions.happy * 100) / 100,
            sad: Math.round(expressions.sad * 100) / 100,
            angry: Math.round(expressions.angry * 100) / 100,
            fearful: Math.round(expressions.fearful * 100) / 100,
            disgusted: Math.round(expressions.disgusted * 100) / 100,
            surprised: Math.round(expressions.surprised * 100) / 100,
          },
          timestamp: Date.now(),
        };

        // Final check before setting state
        if (isActiveRef.current && detectionId === detectionIdRef.current) {
          setEmotionData(newEmotionData);
        }
      }
    } catch (err: any) {
      // Outer catch for any other errors
      const errorMsg = err?.message || "";
      if (
        !errorMsg.includes("Box.constructor") &&
        !errorMsg.includes("expected box")
      ) {
        if (isActiveRef.current && detectionId === detectionIdRef.current) {
          console.warn("Detection wrapper error:", errorMsg);
        }
      }
    } finally {
      // Only clear processing flag if this is the current detection
      if (detectionId === detectionIdRef.current) {
        isProcessingRef.current = false;
      }
    }
  }, []);

  const startDetection = useCallback(
    async (videoElement: HTMLVideoElement) => {
      console.log("🎬 Starting emotion detection...");

      // Stop any existing detection first
      stopDetection();

      if (!modelsLoadedRef.current) {
        console.error("❌ Models not loaded yet");
        setError("Models not loaded yet");
        return;
      }

      videoRef.current = videoElement;
      isActiveRef.current = true;
      setIsDetecting(true);
      setError(null);

      // Increment detection ID to cancel any pending detections
      detectionIdRef.current++;

      // Wait for video to be ready
      if (videoElement.readyState < 3) {
        await new Promise((resolve) => {
          const timeout = setTimeout(resolve, 3000);
          const checkReady = () => {
            if (videoElement.readyState >= 3) {
              clearTimeout(timeout);
              videoElement.removeEventListener("canplay", checkReady);
              resolve(null);
            }
          };

          if (videoElement.readyState >= 3) {
            checkReady();
          } else {
            videoElement.addEventListener("canplay", checkReady);
          }
        });
      }

      // Only start if still active
      if (isActiveRef.current && videoRef.current) {
        const currentDetectionId = detectionIdRef.current;

        // Run first detection
        await detectEmotions(currentDetectionId);

        // Start interval
        if (
          isActiveRef.current &&
          currentDetectionId === detectionIdRef.current
        ) {
          detectionIntervalRef.current = setInterval(() => {
            if (isActiveRef.current) {
              detectEmotions(detectionIdRef.current);
            }
          }, 500);
          console.log("✅ Emotion detection started");
        }
      }
    },
    [detectEmotions],
  );

  const stopDetection = useCallback(() => {
    console.log("🛑 Stopping emotion detection");

    // FIRST: Set active flag to false
    isActiveRef.current = false;
    setIsDetecting(false);

    // SECOND: Increment ID to cancel pending detections
    detectionIdRef.current++;

    // THIRD: Clear interval
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
      detectionIntervalRef.current = null;
    }

    // FOURTH: Clear video reference
    videoRef.current = null;

    // FIFTH: Clear emotion data
    setEmotionData(null);

    // FINALLY: Reset processing flag
    isProcessingRef.current = false;
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      isActiveRef.current = false;
      detectionIdRef.current++;
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
        detectionIntervalRef.current = null;
      }
      videoRef.current = null;
      isProcessingRef.current = false;
    };
  }, []);

  return {
    isModelLoaded,
    isDetecting,
    emotionData,
    startDetection,
    stopDetection,
    error,
  };
};
