"use client";

import { useCallback, useEffect, useRef } from "react";
import type { MouseEvent, PointerEvent } from "react";
import CarCard from "@/components/sections/CarCard";
import type { Car } from "@/types/cars";

interface FeaturedCarsSliderProps {
  cars: Car[];
  label: string;
}

interface DragState {
  pointerId: number;
  startX: number;
  lastX: number;
  lastTime: number;
  moved: boolean;
}

const MIN_ITEMS = 8;
const COPIES = 3;
const ACTIVE_COPY = 1;
const DRAG_THRESHOLD = 6;
const IDLE_RELEASE_MS = 80;
const SNAP_DURATION_MS = 450;
const SNAP_PROJECTION_MS = 180;

const VIEWPORT_CLASS = [
  "overflow-x-clip px-[var(--pad)] [container-type:inline-size]",
  "[--gap:0.75rem] [--pad:1.75rem]",
  "sm:[--gap:1.25rem] sm:[--pad:3rem]",
  "lg:[--pad:3.75rem]",
].join(" ");

const TRACK_CLASS =
  "flex w-max cursor-grab touch-pan-y select-none gap-[var(--gap)] py-2 will-change-transform active:cursor-grabbing";

const SLIDE_CLASS = [
  "w-[100cqw] shrink-0",
  "sm:w-[calc((100cqw_-_var(--gap))/2)]",
  "lg:w-[calc((100cqw_-_2*var(--gap))/3)]",
].join(" ");

const NAV_BUTTON_CLASS =
  "inline-flex h-10 w-10 cursor-pointer items-center justify-center bg-accent text-secondary transition-colors hover:bg-secondary-dark hover:text-yellow-400 focus:outline-none focus:ring-2 focus:ring-secondary-dark focus:ring-offset-2 focus:ring-offset-surface";

export default function FeaturedCarsSlider({
  cars,
  label,
}: FeaturedCarsSliderProps) {
  const trackRef = useRef<HTMLUListElement>(null);
  const offsetRef = useRef(0);
  const targetRef = useRef(0);
  const velocityRef = useRef(0);
  const spanRef = useRef(0);
  const stepRef = useRef(0);
  const frameRef = useRef(0);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);

  const repeats = Math.ceil(MIN_ITEMS / Math.max(cars.length, 1));
  const baseCars = Array.from({ length: repeats }, () => cars).flat();
  const slides = Array.from({ length: COPIES }, (_, copy) =>
    baseCars.map((car, index) => ({
      car,
      copy,
      key: `${copy}-${index}-${car.id}`,
    })),
  ).flat();

  const paint = useCallback(() => {
    const track = trackRef.current;
    const span = spanRef.current;
    if (!track || !span) return;

    const wrapped = ((offsetRef.current % span) + span) % span;
    const position = ACTIVE_COPY * span + wrapped;
    track.style.transform = `translate3d(${-position}px, 0, 0)`;
  }, []);

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const items = track.children;
    const perCopy = items.length / COPIES;
    const first = items[0] as HTMLElement | undefined;
    const second = items[1] as HTMLElement | undefined;
    const nextCopy = items[perCopy] as HTMLElement | undefined;

    const previousStep = stepRef.current;
    const nextStep = first && second ? second.offsetLeft - first.offsetLeft : 0;

    spanRef.current =
      first && nextCopy ? nextCopy.offsetLeft - first.offsetLeft : 0;
    stepRef.current = nextStep;

    if (previousStep && nextStep) {
      const index = Math.round(targetRef.current / previousStep);
      offsetRef.current = index * nextStep;
      targetRef.current = index * nextStep;
    }

    paint();
  }, [paint]);

  useEffect(() => {
    measure();

    const track = trackRef.current;
    const observer = new ResizeObserver(measure);
    if (track) observer.observe(track);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frameRef.current);
    };
  }, [measure, cars]);

  const snapToNearest = (offset: number) => {
    const step = stepRef.current;
    return step ? Math.round(offset / step) * step : offset;
  };

  const animateTo = (target: number) => {
    cancelAnimationFrame(frameRef.current);
    targetRef.current = target;

    const from = offsetRef.current;
    const distance = target - from;
    const startedAt = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / SNAP_DURATION_MS);
      const eased = 1 - Math.pow(1 - progress, 3);

      offsetRef.current = from + distance * eased;
      paint();

      if (progress < 1) frameRef.current = requestAnimationFrame(step);
    };

    frameRef.current = requestAnimationFrame(step);
  };

  const slideBy = (direction: 1 | -1) => {
    velocityRef.current = 0;
    animateTo(targetRef.current + stepRef.current * direction);
  };

  const handlePointerDown = (event: PointerEvent<HTMLUListElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    cancelAnimationFrame(frameRef.current);
    velocityRef.current = 0;
    suppressClickRef.current = false;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      moved: false,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLUListElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    if (!drag.moved) {
      if (Math.abs(event.clientX - drag.startX) < DRAG_THRESHOLD) return;
      drag.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    const deltaX = event.clientX - drag.lastX;
    const elapsed = Math.max(1, event.timeStamp - drag.lastTime);

    offsetRef.current -= deltaX;
    velocityRef.current = velocityRef.current * 0.4 + (-deltaX / elapsed) * 0.6;
    drag.lastX = event.clientX;
    drag.lastTime = event.timeStamp;
    paint();
  };

  const handlePointerEnd = (event: PointerEvent<HTMLUListElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    dragRef.current = null;

    if (!drag.moved) {
      animateTo(targetRef.current);
      return;
    }

    suppressClickRef.current = true;
    if (event.timeStamp - drag.lastTime > IDLE_RELEASE_MS) {
      velocityRef.current = 0;
    }

    const projected =
      offsetRef.current + velocityRef.current * SNAP_PROJECTION_MS;
    animateTo(snapToNearest(projected));
  };

  const handleClickCapture = (event: MouseEvent<HTMLUListElement>) => {
    if (!suppressClickRef.current) return;

    suppressClickRef.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <section aria-roledescription="carousel" aria-label={label}>
      <div className={VIEWPORT_CLASS}>
        <ul
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onClickCapture={handleClickCapture}
          onDragStart={(event) => event.preventDefault()}
          className={TRACK_CLASS}
        >
          {slides.map(({ car, copy, key }) => (
            <li
              key={key}
              aria-hidden={copy !== ACTIVE_COPY ? true : undefined}
              className={SLIDE_CLASS}
            >
              <CarCard car={car} />
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-8 flex justify-center gap-5">
        <button
          type="button"
          aria-label="Mobil sebelumnya"
          onClick={() => slideBy(-1)}
          className={NAV_BUTTON_CLASS}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="h-6 w-6"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>

        <button
          type="button"
          aria-label="Mobil berikutnya"
          onClick={() => slideBy(1)}
          className={NAV_BUTTON_CLASS}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="h-6 w-6"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </div>
    </section>
  );
}
