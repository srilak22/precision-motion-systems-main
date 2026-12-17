import React, { useState } from 'react';
import { UseCaseSpec } from '../data/useCaseRegistry';

interface UseCaseVisualProps {
  useCase: UseCaseSpec;
  className?: string;
  aspectClass?: string;
}

/**
 * Photorealistic industrial application visual for each of the 18 use cases.
 * Uses local high-resolution industrial photography/renders in /images/<id>.jpg
 * with lazy loading, aspect-ratio lock, and smooth hover zoom.
 */
export const UseCaseVisual: React.FC<UseCaseVisualProps> = ({
  useCase,
  className = '',
  aspectClass = 'aspect-[16/10]',
}) => {
  const [imgError, setImgError] = useState(false);
  const src = imgError ? '/images/hero-heavy-robot.jpg' : `/images/${useCase.id}.jpg`;

  return (
    <div
      className={`relative w-full ${aspectClass} bg-slate-100 overflow-hidden ${className}`}
    >
      <img
        src={src}
        alt={`${useCase.industry} — ${useCase.name}`}
        loading="lazy"
        decoding="async"
        onError={() => setImgError(true)}
        className="w-full h-full object-cover img-zoom"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/45 via-transparent to-transparent" />
      <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5">
        <span className="rounded-md bg-white/92 backdrop-blur-sm border border-slate-200/80 px-2 py-0.5 text-[10px] font-mono-tech font-bold uppercase tracking-wider text-slate-800 shadow-sm">
          {useCase.industry}
        </span>
      </div>
      <div className="pointer-events-none absolute bottom-3 right-3">
        <span className="rounded-md bg-slate-900/80 backdrop-blur-sm px-2 py-0.5 text-[10px] font-mono-tech font-semibold text-white">
          {useCase.archetype}
        </span>
      </div>
    </div>
  );
};
