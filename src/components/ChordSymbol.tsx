import React from 'react';

export interface DisplayChordParts {
  /** Fallback plain text when chord does not start with a standard pitch root (e.g. "N.C.", "%") */
  plain?: string;
  rootLetter?: string;
  accidental?: string;
  quality?: string;
  bass?: string;
}

/**
 * Splits a chord symbol into visual typographic parts (root, accidental, quality/tensions, slash bass)
 * while preserving the user's original notation (never rewriting e.g. Em7 -> E-7 or Fmaj7 -> FΔ7).
 * Non-slash fractions such as 6/9 are preserved inside `quality`.
 */
export function splitChordForDisplay(raw: string): DisplayChordParts {
  const trimmed = raw.trim();
  if (!trimmed) return { plain: '—' };

  let mainPart = trimmed;
  let bass: string | undefined;

  // Match trailing slash bass note only (A-G + optional accidental), so 6/9 stays intact
  const slashMatch = trimmed.match(/^(.+?)\/([A-Ga-g](?:bb|##|b|#|♭|♯)?)$/);
  if (slashMatch) {
    mainPart = slashMatch[1].trim();
    bass = slashMatch[2];
  }

  const rootMatch = mainPart.match(/^([A-Ga-g])(bb|##|b|#|♭|♯)?(.*)$/);
  if (!rootMatch) {
    return { plain: trimmed };
  }

  return {
    rootLetter: rootMatch[1],
    accidental: rootMatch[2] || undefined,
    quality: rootMatch[3].trim() || undefined,
    bass,
  };
}

interface ChordSymbolProps {
  chord: string;
  className?: string;
}

export const ChordSymbol: React.FC<ChordSymbolProps> = ({ chord, className = '' }) => {
  const parts = splitChordForDisplay(chord);

  if (parts.plain !== undefined) {
    return (
      <span
        className={`inline-block whitespace-nowrap leading-none font-semibold tracking-[-0.02em] ${className}`}
      >
        {parts.plain}
      </span>
    );
  }

  const rootGroup = (
    <span className="inline-flex items-baseline leading-[0.9]">
      <span className="font-semibold tracking-[-0.03em]">{parts.rootLetter}</span>
      {parts.accidental && (
        <span className="ml-[0.01em] text-[0.68em] leading-none font-semibold">
          {parts.accidental}
        </span>
      )}
    </span>
  );

  // Standard (non-slash) chord: large root + compact quality on baseline
  if (!parts.bass) {
    return (
      <span className={`inline-flex items-baseline whitespace-nowrap leading-[0.9] ${className}`}>
        {rootGroup}
        {parts.quality && (
          <span className="ml-[0.02em] text-[0.58em] leading-none font-medium tracking-[-0.03em]">
            {parts.quality}
          </span>
        )}
      </span>
    );
  }

  // iReal Pro-style stacked slash chord: full-height root on left,
  // quality stacked directly above /Bass on the right so total height matches regular chords
  return (
    <span className={`inline-flex items-center whitespace-nowrap leading-[0.9] ${className}`}>
      {rootGroup}
      <span className="ml-[0.02em] inline-flex flex-col items-start justify-center leading-none">
        {parts.quality ? (
          <span className="text-[0.52em] leading-[0.92] font-medium tracking-[-0.03em]">
            {parts.quality}
          </span>
        ) : (
          <span aria-hidden="true" className="h-[0.42em]" />
        )}
        <span className="-ml-[0.14em] mt-[0.03em] text-[0.48em] leading-[0.92] font-semibold tracking-[-0.03em]">
          /{parts.bass}
        </span>
      </span>
    </span>
  );
};
