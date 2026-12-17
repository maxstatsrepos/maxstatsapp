"use client";

import { useEffect, useState } from "react";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

export default function Crest({
  src,
  name,
  size = 40,
  className = "",
}: {
  src?: string | null;
  name: string;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const pad = Math.max(2, Math.round(size * 0.1));
  const radius = Math.round(size * 0.28);

  return (
    <span
      className={`inline-grid shrink-0 place-items-center overflow-hidden bg-ink-800/80 ring-1 ring-line ${className}`}
      style={{ width: size, height: size, padding: pad, borderRadius: radius }}
    >
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name}
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]"
        />
      ) : (
        <span
          className="font-bold text-fog/90"
          style={{ fontSize: Math.max(10, size * 0.34) }}
        >
          {initials(name) || "?"}
        </span>
      )}
    </span>
  );
}
