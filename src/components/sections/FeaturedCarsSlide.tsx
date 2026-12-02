"use client";

import { useCallback, useEffect, useRef } from "react";
import type { MouseEvent, PointerEvent } from "react";
import {
  faChevronLeft,
  faChevronRight,
} from "@fortawesome/free-solid-svg-icons";
import CarCard from "@/components/sections/CarCard";
import FontAwesomeIcon from "@/components/common/FontAwesomeIcon";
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
const DRAG_THRESHOLD = 6;
const IDLE_RELEASE_MS = 80;
const SLIDE_DURATION_MS = 450;
const FRICTION = 0.95;
const MIN_VELOCITY = 0.02;

const NAV_BUTTON_CLASS =
  "inline-flex h-10 w-10 cursor-pointer items-center justify-center bg-accent text-secondary transition-colors hover:bg-accent-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

export default function FeaturedCarsSlider({
  cars,
  label,
}: FeaturedCarsSliderProps) {
  const trackRef = useRef<HTMLUListElement>(null);
  const offsetRef = useRef(0);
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

    const position = ((offsetRef.current % span) + span) % span;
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

    spanRef.current =
      first && nextCopy ? nextCopy.offsetLeft - first.offsetLeft : 0;
    stepRef.current =
      first && second ? second.offsetLeft - first.offsetLeft : 0;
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

  const glide = () => {
    let previous = performance.now();

    const step = (now: number) => {
      const elapsed = now - previous;
      previous = now;

      offsetRef.current += velocityRef.current * elapsed;
      velocityRef.current *= Math.pow(FRICTION, elapsed / 16);
      paint();

      if (Math.abs(velocityRef.current) > MIN_VELOCITY) {
        frameRef.current = requestAnimationFrame(step);
      }
    };

    frameRef.current = requestAnimationFrame(step);
  };

  const slideBy = (direction: 1 | -1) => {
    cancelAnimationFrame(frameRef.current);
    velocityRef.current = 0;

    const distance = stepRef.current * direction;
    const startedAt = performance.now();
    let travelled = 0;

    const step = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / SLIDE_DURATION_MS);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = distance * eased;

      offsetRef.current += next - travelled;
      travelled = next;
      paint();

      if (progress < 1) frameRef.current = requestAnimationFrame(step);
    };

    frameRef.current = requestAnimationFrame(step);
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
    if (!drag.moved) return;

    suppressClickRef.current = true;
    if (event.timeStamp - drag.lastTime > IDLE_RELEASE_MS) {
      velocityRef.current = 0;
    }
    glide();
  };

  const handleClickCapture = (event: MouseEvent<HTMLUListElement>) => {
    if (!suppressClickRef.current) return;

    suppressClickRef.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <section aria-roledescription="carousel" aria-label={label}>
      <div className="overflow-x-clip px-4 sm:px-6 lg:px-8">
        <ul
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onClickCapture={handleClickCapture}
          onDragStart={(event) => event.preventDefault()}
          className="flex w-max cursor-grab touch-pan-y select-none gap-4 py-2 will-change-transform active:cursor-grabbing sm:gap-6"
        >
          {slides.map(({ car, copy, key }) => (
            <li
              key={key}
              aria-hidden={copy > 0 ? true : undefined}
              className="w-[82vw] shrink-0 sm:w-[44vw] lg:w-[30vw] 2xl:w-[32rem]"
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
          <FontAwesomeIcon
            icon={faChevronLeft}
            aria-hidden="true"
            className="h-4 w-4"
          />
        </button>

        <button
          type="button"
          aria-label="Mobil berikutnya"
          onClick={() => slideBy(1)}
          className={NAV_BUTTON_CLASS}
        >
          <FontAwesomeIcon
            icon={faChevronRight}
            aria-hidden="true"
            className="h-4 w-4"
          />
        </button>
      </div>
    </section>
  );
}
