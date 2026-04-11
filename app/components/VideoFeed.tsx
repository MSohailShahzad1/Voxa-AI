"use client";

import { useRef, forwardRef, useImperativeHandle, useEffect } from "react";
import Webcam from "react-webcam";
import { CameraOff } from "lucide-react";

interface VideoFeedProps {
  isActive: boolean;
}

export interface VideoFeedHandle {
  getVideoElement: () => HTMLVideoElement | null;
}

const VideoFeed = forwardRef<VideoFeedHandle, VideoFeedProps>(
  ({ isActive }, ref) => {
    const webcamRef = useRef<Webcam>(null);

    useImperativeHandle(ref, () => ({
      getVideoElement: () => {
        // Always return the video element if it exists
        return webcamRef.current?.video || null;
      },
    }));

    const videoConstraints = {
      width: 640,
      height: 480,
      facingMode: "user",
      aspectRatio: 4 / 3,
    };

    // Cleanup camera stream on unmount
    useEffect(() => {
      return () => {
        const video = webcamRef.current?.video;
        if (video && video.srcObject) {
          const stream = video.srcObject as MediaStream;
          stream?.getTracks().forEach((track) => track.stop());
        }
      };
    }, []);

    if (!isActive) {
      return (
        <div className="aspect-video bg-slate-900 rounded-lg flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 bg-slate-800 rounded-full mx-auto mb-2 flex items-center justify-center">
              <CameraOff className="w-6 h-6 text-slate-500" />
            </div>
            <p className="text-slate-500 text-xs">Camera off</p>
          </div>
        </div>
      );
    }

    return (
      <div className="relative aspect-video bg-slate-900 rounded-lg overflow-hidden">
        <Webcam
          ref={webcamRef}
          audio={false}
          mirrored={true}
          videoConstraints={videoConstraints}
          screenshotFormat="image/jpeg"
          className="w-full h-full object-cover"
          onUserMedia={() => console.log("📹 Camera started")}
          onUserMediaError={(err) => console.error("❌ Camera error:", err)}
        />

        <div className="absolute top-2 right-2">
          <div className="flex items-center gap-1.5 bg-black/50 backdrop-blur-sm px-2 py-1 rounded-full">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            <span className="text-[10px] text-white font-medium">LIVE</span>
          </div>
        </div>
      </div>
    );
  },
);

VideoFeed.displayName = "VideoFeed";

export default VideoFeed;
