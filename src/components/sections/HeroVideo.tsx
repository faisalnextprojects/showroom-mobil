"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";

interface HeroVideoProps {
  poster: string;
  videoUrl: string;
}

const STORAGE_KEY = "hero_video_time";
const MAX_LOOP_SECONDS = 30;

export default function HeroVideo({ poster, videoUrl }: HeroVideoProps) {
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const savedTime = sessionStorage.getItem(STORAGE_KEY);
    if (savedTime) {
      const parsedTime = parseFloat(savedTime);
      if (
        !Number.isNaN(parsedTime) &&
        parsedTime > 0 &&
        parsedTime < MAX_LOOP_SECONDS
      ) {
        video.currentTime = parsedTime;
      }
    }

    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {});
    }
  }, []);

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;

    const currentTime = video.currentTime;
    sessionStorage.setItem(STORAGE_KEY, currentTime.toString());

    if (currentTime >= MAX_LOOP_SECONDS) {
      video.currentTime = 0;
      sessionStorage.setItem(STORAGE_KEY, "0");
      video.play().catch(() => {});
    }
  };

  return (
    <figure className="relative m-0 h-full w-full overflow-hidden bg-neutral-950">
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-10 h-full w-full bg-transparent transition-opacity duration-500 ease-out ${
          isVideoPlaying ? "opacity-0" : "opacity-100"
        }`}
      >
        <Image
          src={poster}
          alt=""
          fill
          priority
          sizes="100vw"
          className="border-none object-cover outline-none"
        />
      </div>

      <video
        ref={videoRef}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        aria-label="Hero showcase video"
        onPlaying={() => setIsVideoPlaying(true)}
        onTimeUpdate={handleTimeUpdate}
        className="pointer-events-none h-full w-full transform-gpu border-none bg-neutral-950 object-cover outline-none"
      >
        <source src={videoUrl} type="video/mp4" />
      </video>
    </figure>
  );
}
