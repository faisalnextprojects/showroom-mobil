"use client";

import Image from "next/image";
import { useState } from "react";

type BrandLogoProps = {
  src: string;
  brand: string;
  sizes: string;
};

export default function BrandLogo({ src, brand, sizes }: BrandLogoProps) {
  const [failed, setFailed] = useState(false);

  return (
    <span className="absolute inset-0 translate-x-0 lg:transform-gpu lg:backface-hidden lg:will-change-transform lg:[@media(hover:none),(pointer:coarse)]:translate-x-[12.5%] lg:[@media(hover:hover)_and_(pointer:fine)]:translate-x-[35%] lg:[@media(hover:hover)_and_(pointer:fine)]:transition-transform lg:[@media(hover:hover)_and_(pointer:fine)]:duration-700 lg:[@media(hover:hover)_and_(pointer:fine)]:ease-[cubic-bezier(0.22,1,0.36,1)] lg:group-hover:translate-x-[12.5%] lg:group-focus-visible:translate-x-[12.5%] motion-reduce:transition-none!">
      {failed ? (
        <span className="flex size-full items-center justify-center text-center text-lg font-black uppercase tracking-wider text-neutral-400">
          {brand}
        </span>
      ) : (
        <Image
          src={src}
          alt={`Logo ${brand}`}
          fill
          sizes="(max-width: 1024px) 45vw, 30vw"
          className="object-contain lg:scale-128"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}
