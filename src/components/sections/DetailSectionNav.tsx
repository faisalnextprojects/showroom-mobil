"use client";

import { useEffect, useRef, useState } from "react";

export interface DetailSectionLink {
  id: string;
  label: string;
}

interface DetailSectionNavProps {
  links: DetailSectionLink[];
}

interface IndicatorPosition {
  top: number;
  height: number;
}

const HEADER_OFFSET_PX = 160;

function findActiveSectionId(links: DetailSectionLink[]): string {
  const viewportHeight = window.innerHeight;
  const scrollableHeight =
    document.documentElement.scrollHeight - viewportHeight;

  const progress =
    scrollableHeight > 0
      ? Math.min(1, Math.max(0, window.scrollY / scrollableHeight))
      : 0;

  // Batas aktif turun dari bawah header (di atas halaman) sampai dasar layar (di akhir halaman)
  const threshold =
    HEADER_OFFSET_PX + (viewportHeight - HEADER_OFFSET_PX) * progress;

  let activeId = links[0]?.id ?? "";

  for (const { id } of links) {
    const section = document.getElementById(id);
    if (section && section.getBoundingClientRect().top <= threshold) {
      activeId = id;
    }
  }

  return activeId;
}

export default function DetailSectionNav({ links }: DetailSectionNavProps) {
  const [activeId, setActiveId] = useState(links[0]?.id ?? "");
  const [indicator, setIndicator] = useState<IndicatorPosition | null>(null);
  const itemRefs = useRef<Record<string, HTMLLIElement | null>>({});

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      setActiveId(findActiveSectionId(links));
    };

    const scheduleUpdate = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", scheduleUpdate, {
      passive: true,
      capture: true,
    });
    window.addEventListener("resize", scheduleUpdate);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scheduleUpdate, true);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [links]);

  useEffect(() => {
    const activeItem = itemRefs.current[activeId];
    if (!activeItem) return;

    setIndicator({
      top: activeItem.offsetTop,
      height: activeItem.offsetHeight,
    });
  }, [activeId]);

  const handleClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    id: string,
  ) => {
    const section = document.getElementById(id);
    if (!section) return;

    event.preventDefault();
    section.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <nav aria-label="Navigasi bagian halaman" className="sticky top-32">
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-0.5 bg-line"
      />

      {indicator && (
        <span
          aria-hidden="true"
          style={{ top: indicator.top, height: indicator.height }}
          className="absolute left-0 w-[3px] bg-secondary transition-[top,height] duration-300 ease-out"
        />
      )}

      <ul className="space-y-6">
        {links.map(({ id, label }) => {
          const isActive = id === activeId;

          return (
            <li
              key={id}
              ref={(node) => {
                itemRefs.current[id] = node;
              }}
            >
              <a
                href={`#${id}`}
                onClick={(event) => handleClick(event, id)}
                aria-current={isActive ? "location" : undefined}
                className={`block px-6 py-2 text-sm font-bold uppercase transition-colors ${
                  isActive
                    ? "text-accent"
                    : "text-secondary underline underline-offset-4 hover:text-secondary-dark"
                }`}
              >
                {label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
