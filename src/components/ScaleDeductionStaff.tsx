import React, { useEffect, useRef } from 'react';
import { Accidental, Formatter, Renderer, Stave, StaveNote, Voice } from 'vexflow';
import { DeductionResult } from '../theory/deduction';
import { accidentalToString, formatNoteName, toVexKey } from '../theory/notes';

interface ScaleDeductionStaffProps {
  deduction: DeductionResult;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function createSvgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

export const ScaleDeductionStaff: React.FC<ScaleDeductionStaffProps> = ({ deduction }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.innerHTML = '';

    const cols = deduction.columns;
    const colSpacing = 66;
    const leftLabelWidth = 82;
    const staveStartX = leftLabelWidth;
    const staveWidth = Math.max(540, cols.length * colSpacing + 76);
    const totalWidth = staveStartX + staveWidth + 24;
    const totalHeight = 262;

    const renderer = new Renderer(container, Renderer.Backends.SVG);
    renderer.resize(totalWidth, totalHeight);
    const ctx = renderer.getContext();

    // Draw Bass Clef stave
    const stave = new Stave(staveStartX, 24, staveWidth);
    stave.addClef('bass');
    stave.setContext(ctx).draw();

    // Build VexFlow StaveNotes (whole notes for clean, stemless stacked readability)
    const staveNotes = cols.map((col) => {
      const keys = col.staffNotes.map(toVexKey);
      const note = new StaveNote({
        clef: 'bass',
        keys,
        duration: 'w',
      });

      // Attach explicit accidentals
      col.staffNotes.forEach((pitched, idx) => {
        if (col.isStacked) {
          const acc = pitched.accidental === 0 ? 'n' : accidentalToString(pitched.accidental);
          note.addModifier(new Accidental(acc), idx);
        } else if (pitched.accidental !== 0) {
          note.addModifier(new Accidental(accidentalToString(pitched.accidental)), idx);
        }
      });

      // Color-code noteheads by role
      if (col.isStacked) {
        col.staffNotes.forEach((pitched, idx) => {
          const isKeyPitch = col.keyNote && pitched.accidental === col.keyNote.accidental;
          const color = isKeyPitch ? '#1D4ED8' : '#B45309';
          note.setKeyStyle(idx, { fillStyle: color, strokeStyle: color });
        });
      } else if (col.isChordRoot) {
        note.setKeyStyle(0, { fillStyle: '#B45309', strokeStyle: '#B45309' });
      } else if (col.isChordTone) {
        note.setKeyStyle(0, { fillStyle: '#C2410C', strokeStyle: '#C2410C' });
      } else if (col.chordDegreeLabel === null) {
        note.setKeyStyle(0, { fillStyle: '#57534E', strokeStyle: '#57534E' });
      } else {
        note.setKeyStyle(0, { fillStyle: '#1F1D1A', strokeStyle: '#1F1D1A' });
      }

      return note;
    });

    const voice = new Voice({ numBeats: cols.length * 4, beatValue: 4 });
    voice.setStrict(false);
    voice.addTickables(staveNotes);

    new Formatter().joinVoices([voice]).format([voice], staveWidth - 78);
    voice.draw(ctx, stave);

    const svg = container.querySelector('svg');
    if (!svg) return;

    // Extract exact rendered X center for every notehead
    const centers = staveNotes.map((n) => n.getAbsoluteX() + 7);

    // Highlight background band for the chord-scale span (from chord root to octave)
    const chordStartIdx = deduction.chordStartIndex;
    const chordEndIdx = Math.min(cols.length - 1, chordStartIdx + 7);
    if (centers[chordStartIdx] !== undefined && centers[chordEndIdx] !== undefined) {
      const bandLeft = centers[chordStartIdx] - 26;
      const bandRight = centers[chordEndIdx] + 26;
      const band = createSvgEl('rect', {
        x: bandLeft,
        y: 198,
        width: bandRight - bandLeft,
        height: 36,
        rx: 10,
        fill: '#FEF3C7',
        stroke: '#F59E0B',
        'stroke-opacity': '0.45',
        'stroke-width': 1,
      });
      svg.appendChild(band);
    }

    // Left row captions
    const rowY = {
      note: 152,
      keyDeg: 184,
      chordDeg: 221,
    };

    const addRowCaption = (y: number, label: string, color: string) => {
      const text = createSvgEl('text', {
        x: leftLabelWidth - 10,
        y,
        'text-anchor': 'end',
        fill: color,
        stroke: 'none',
        'font-size': 12,
        'font-weight': 700,
        'font-family': 'ui-sans-serif, system-ui, sans-serif',
      });
      text.textContent = label;
      svg.appendChild(text);
    };

    addRowCaption(rowY.note, '音名', '#57534E');
    addRowCaption(rowY.keyDeg, `${deduction.key} 調級數`, '#1D4ED8');
    addRowCaption(rowY.chordDeg, `${formatNoteName(deduction.chord.root)} 根音`, '#B45309');

    // Subtle divider lines between label rows
    svg.appendChild(
      createSvgEl('line', {
        x1: 8,
        y1: 162,
        x2: totalWidth - 12,
        y2: 162,
        stroke: '#E7DFD1',
        'stroke-width': 1,
      })
    );
    svg.appendChild(
      createSvgEl('line', {
        x1: 8,
        y1: 194,
        x2: totalWidth - 12,
        y2: 194,
        stroke: '#E7DFD1',
        'stroke-width': 1,
      })
    );

    // Draw aligned labels for each column
    cols.forEach((col, i) => {
      const cx = centers[i];

      // 1. Note name
      const noteText = createSvgEl('text', {
        x: cx,
        y: rowY.note,
        'text-anchor': 'middle',
        fill: col.isStacked || col.isChordRoot ? '#B45309' : '#1F1D1A',
        stroke: 'none',
        'font-size': col.isStacked ? 13 : 15,
        'font-weight': 700,
        'font-family': 'ui-sans-serif, system-ui, sans-serif',
      });
      noteText.textContent = col.noteLabel;
      svg.appendChild(noteText);

      // 2. Key degree (Row 1 — Blue)
      const keyDegText = createSvgEl('text', {
        x: cx,
        y: rowY.keyDeg,
        'text-anchor': 'middle',
        fill: '#1D4ED8',
        stroke: 'none',
        'font-size': col.isStacked ? 12 : 14,
        'font-weight': 700,
        'font-family': 'ui-monospace, SFMono-Regular, Menlo, monospace',
      });
      keyDegText.textContent = col.keyDegreeLabel;
      svg.appendChild(keyDegText);

      // 3. Chord root degree (Row 2 — Amber)
      if (col.chordDegreeLabel !== null) {
        const chordDegText = createSvgEl('text', {
          x: cx,
          y: rowY.chordDeg,
          'text-anchor': 'middle',
          fill: col.isChordRoot ? '#92400E' : '#B45309',
          stroke: 'none',
          'font-size': col.isChordRoot ? 15 : 14,
          'font-weight': col.isChordRoot || col.isChordTone ? 800 : 700,
          'font-family': 'ui-monospace, SFMono-Regular, Menlo, monospace',
        });
        chordDegText.textContent = col.chordDegreeLabel;
        svg.appendChild(chordDegText);
      }
    });

    container.style.width = '100%';
    container.style.height = 'auto';

    svg.setAttribute('viewBox', `0 0 ${totalWidth} ${totalHeight}`);
    svg.setAttribute('width', '100%');
    svg.removeAttribute('height');
    svg.style.display = 'block';
    svg.style.width = '100%';
    svg.style.maxWidth = '100%';
    svg.style.height = 'auto';
  }, [deduction]);

  return (
    <div className="overflow-x-auto rounded-xl border border-[#E5DEC9] bg-[#FDFBF7] px-2 py-3">
      <div ref={containerRef} className="w-full" />
    </div>
  );
};
