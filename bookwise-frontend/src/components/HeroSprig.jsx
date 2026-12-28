import './HeroSprig.css';

// Where each leaf joins the stem, which way it points (degrees) and its size.
const LEAVES = [
  { x: 254, y: 404, turn: -64, size: 1.45, tone: 'mid' },
  { x: 260, y: 384, turn: 62, size: 1.45, tone: 'deep' },
  { x: 272, y: 286, turn: -72, size: 1.85, tone: 'deep' },
  { x: 274, y: 262, turn: 70, size: 1.8, tone: 'fresh' },
  { x: 268, y: 180, turn: -48, size: 1.7, tone: 'fresh' },
  { x: 265, y: 158, turn: 46, size: 1.7, tone: 'mid' },
  { x: 258, y: 112, turn: -3, size: 0.95, tone: 'deep' },
];

// The veins of one side are ruled like lines of text on a page.
const VEINS = [-30, -48, -66, -84, -102];

/** A sprig growing up behind the books: in a book, a page is called a leaf. */
export default function HeroSprig() {
  return (
    <svg className="sprig" viewBox="0 0 520 470" aria-hidden="true">
      <path className="sprig__stem" d="M228 468C262 400 284 300 270 210 266 170 260 140 258 108" pathLength="1" />
      {LEAVES.map((leaf, index) => (
        <g key={leaf.y} transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.turn}) scale(${leaf.size})`}>
          <g className={`sprig__leaf sprig__leaf--${leaf.tone}`} style={{ animationDelay: `${180 + index * 90}ms` }}>
            <path d="M0 0C-34 -26 -44 -78 0 -140 44 -78 34 -26 0 0Z" />
            <path className="sprig__vein" d="M0 -4V-128" />
            {VEINS.map((y) => {
              const reach = 25 - Math.abs(y + 58) * 0.24;
              return <path key={y} className="sprig__vein sprig__vein--line" d={`M4 ${y}L${reach} ${y - 9}M-4 ${y}L${-reach} ${y - 9}`} />;
            })}
          </g>
        </g>
      ))}
    </svg>
  );
}
