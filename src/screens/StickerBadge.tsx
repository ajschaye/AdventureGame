import type { Sticker } from '../themes/types.ts';

/** A round sticker with a white edge, or a gold one from the Big trail. */
const inside = 'translate(23 23) scale(.74)';

export function StickerBadge({ sticker, gold = false, asleep = false }: { sticker: Sticker; gold?: boolean; asleep?: boolean }) {
  if (asleep) {
    return (
      <div className="badge asleep">
        <svg viewBox="0 0 120 120" aria-hidden><circle cx={60} cy={60} r={56} fill="#fff" opacity={0.5} /><circle cx={60} cy={60} r={46} fill="#fff" opacity={0.55} /></svg>
        <svg className="silhouette" viewBox="0 0 120 120" aria-hidden><g transform={inside}><sticker.Art /></g></svg>
      </div>
    );
  }
  return (
    <svg className="badge" viewBox="0 0 120 120" aria-hidden>
      <circle cx={60} cy={63} r={55} fill="#1c2f5c" opacity={0.18} />
      <circle cx={60} cy={60} r={56} fill={gold ? 'url(#gold)' : '#fff'} />
      {gold && <circle cx={60} cy={60} r={51} fill="none" stroke="#fff8d6" strokeWidth={2.500} strokeDasharray="2 9" strokeLinecap="round" />}
      <circle cx={60} cy={60} r={46} fill={sticker.color} />
      <ellipse cx={60} cy={94} rx={36} ry={10} fill="#fff" opacity={0.35} />
      <g transform={inside}><sticker.Art /></g>
      <path d="M24 42Q34 20 56 18" stroke="#fff" strokeWidth={5} strokeLinecap="round" fill="none" opacity={0.7} />
    </svg>
  );
}
