import { useId } from 'react';
import { STORY_ART } from './storyArtScenes';

// A cusped palace window; every story cover is a different view through it.
const WINDOW = 'M46 392V252C46 218 74 210 90 196C108 180 138 182 150 160C162 182 192 180 210 196C226 210 254 218 254 252V392Z';

/** Long author lists take two lines. */
function authorLines(author = '') {
  if (author.length <= 32) return [author];
  const split = author.indexOf(', ');
  return split < 0 ? [author] : [author.slice(0, split + 1), author.slice(split + 2)];
}

/** A full-page picture with the title in the sky: the covers of the self-motivation books. */
function PosterArt({ book, art, className }) {
  const id = useId();
  const { sky, ink, lines, size = 30, scene } = art;
  // Cards put a category label over the top 48 units, so the title starts below it.
  const titleTop = 61 + size * 0.72;
  const authorTop = titleTop + (lines.length - 1) * (size + 3) + 24;
  return (
    <svg
      className={className}
      viewBox="0 0 300 420"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={`${book.title} by ${book.author}`}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset="0.85" stopColor={sky[1]} />
        </linearGradient>
      </defs>
      <rect width="300" height="420" fill={`url(#${id})`} />
      {scene}
      <text x="24" fill={ink} fontFamily="var(--font-serif)" fontWeight="700" fontSize={size}>
        {lines.map((line, index) => <tspan key={line} x="24" y={titleTop + index * (size + 3)}>{line}</tspan>)}
      </text>
      <text x="24" y={authorTop} fill={ink} fontFamily="var(--font-sans)" fontWeight="600" fontSize="12.5">{book.author}</text>
    </svg>
  );
}

/** The drawn cover of one of Bookoleaf's own story collections (see storyArtScenes.jsx). */
export default function StoryArt({ book, className = '' }) {
  const id = useId();
  const art = STORY_ART[book.slug];
  if (!art) return null;
  if (art.poster) return <PosterArt book={book} art={art} className={className} />;
  const { base, deep, accent, sky, lines, scene } = art;
  const titleTop = lines.length === 1 ? 92 : 76;
  const authorTop = titleTop + (lines.length - 1) * 31 + 22;

  return (
    <svg
      className={className}
      viewBox="0 0 300 420"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={`${book.title} by ${book.author}`}
    >
      <defs>
        <linearGradient id={`${id}-base`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor={base} />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset="1" stopColor={sky[1]} />
        </linearGradient>
        <clipPath id={`${id}-window`}><path d={WINDOW} /></clipPath>
      </defs>

      <rect width="300" height="420" fill={`url(#${id}-base)`} />
      <g fill="none" stroke={accent}>
        <rect x="19" y="20" width="262" height="380" rx="5" strokeWidth="1.6" />
        <rect x="24" y="25" width="252" height="370" rx="3" strokeDasharray="1 5" strokeLinecap="round" strokeWidth="1.8" opacity="0.7" />
      </g>

      <text textAnchor="middle" fill="#fff6e3" fontFamily="var(--font-serif)" fontWeight="700" fontSize="28">
        {lines.map((line, index) => <tspan key={line} x="150" y={titleTop + index * 31}>{line}</tspan>)}
      </text>
      <text textAnchor="middle" fill={accent} fontFamily="var(--font-sans)" fontWeight="600" fontSize="9.5" letterSpacing="1.1">
        {authorLines(book.author).map((line, index) => (
          <tspan key={line} x="150" y={authorTop + index * 13}>{line.toUpperCase()}</tspan>
        ))}
      </text>

      <g clipPath={`url(#${id}-window)`}>
        <rect x="40" y="150" width="220" height="250" fill={`url(#${id}-sky)`} />
        {scene}
      </g>
      <path d={WINDOW} fill="none" stroke={accent} strokeWidth="4" />
      <path d={WINDOW} fill="none" stroke={deep} strokeWidth="1" />
      <g fill={accent}>
        {[[62, 192], [238, 192]].map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <circle r="3" />
            {[0, 60, 120, 180, 240, 300].map((turn) => <ellipse key={turn} cy="-7" rx="2" ry="3.6" transform={`rotate(${turn})`} />)}
          </g>
        ))}
      </g>
    </svg>
  );
}
