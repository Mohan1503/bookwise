import { STORY_ART } from './storyArtScenes';

const TREES = [[48, 214, 1.1], [352, 208, 1.25], [118, 198, 0.75], [292, 196, 0.8]];

function Tree({ x, y, size }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M-6 0h12l-3-46h-6Z" fill="#9a6236" />
      <circle cy="-62" r="30" fill="#3f9d57" />
      <circle cx="-20" cy="-48" r="20" fill="#4fb067" />
      <circle cx="21" cy="-50" r="19" fill="#4fb067" />
    </g>
  );
}

function Place({ place }) {
  if (place === 'water') {
    return (
      <>
        <Tree x={52} y={206} size={1.05} />
        <path d="M0 232C90 214 150 246 240 230 310 218 350 236 400 226V300H0Z" fill="#58b9e6" />
        <path d="M40 256q14-9 28 0t28 0M210 262q14-9 28 0t28 0M300 246q12-8 24 0t24 0" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
      </>
    );
  }
  if (place === 'palace') {
    return (
      <g>
        <path d="M130 208v-66h140v66Z" fill="#ffd9a0" />
        <path d="M164 142c0-38 72-38 72 0Z" fill="#f08a4b" />
        <path d="M200 100V82M118 124V108M282 124V108" stroke="#d9632b" strokeWidth="4" strokeLinecap="round" />
        <path d="M104 208v-68h28v68ZM268 208v-68h28v68Z" fill="#ffe7bf" />
        <path d="M102 140c0-24 32-24 32 0ZM266 140c0-24 32-24 32 0Z" fill="#f08a4b" />
        <path d="M184 208v-34c0-20 32-20 32 0v34Z" fill="#a8582e" />
      </g>
    );
  }
  if (place === 'village') {
    return (
      <>
        <Tree x={346} y={208} size={1.1} />
        {[[92, 206, 1], [196, 198, 0.8]].map(([x, y, size]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${size})`}>
            <path d="M-34 0v-40h68V0Z" fill="#ffe3b8" />
            <path d="M-46-36 0-76 46-36Z" fill="#d9793e" />
            <path d="M-9 0v-24H9V0Z" fill="#8b5230" />
          </g>
        ))}
      </>
    );
  }
  return TREES.map(([x, y, size]) => <Tree key={x} x={x} y={y} size={size} />);
}

/** The picture on a card. Tapping someone in it says their name. */
export default function KidsScene({ scene, onSay }) {
  const { place, night, characters } = scene;
  return (
    <div className="kids__scene">
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <rect width="400" height="300" fill={night ? '#27316b' : '#a9e0ff'} />
        {night ? (
          <>
            <circle cx="322" cy="56" r="26" fill="#ffeaa3" />
            <circle cx="311" cy="49" r="23" fill="#27316b" />
            <g fill="#fff3c4">{[[60, 40], [130, 74], [200, 34], [256, 88], [90, 104], [366, 112]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.6" />)}</g>
          </>
        ) : (
          <>
            <circle cx="330" cy="56" r="28" fill="#ffd54a" />
            <g fill="#fff" className="kids__clouds">
              <path d="M58 82a15 15 0 0 1 3-30 21 21 0 0 1 40-5 16 16 0 0 1 21 35Z" />
              <path d="M196 60a11 11 0 0 1 2-22 16 16 0 0 1 30-4 12 12 0 0 1 16 26Z" />
            </g>
          </>
        )}
        <path d="M0 196C70 160 140 176 210 190 280 204 340 168 400 184V300H0Z" fill={night ? '#3c7a5a' : '#93d36c'} />
        <Place place={place} />
        {place === 'water' ? null : <path d="M0 232C100 206 180 236 260 226 320 218 360 228 400 220V300H0Z" fill={night ? '#2d6249' : '#6fbf52'} />}
      </svg>
      <div className="kids__cast">
        {characters.map((item) => (
          <button key={item.name} type="button" className="kids__character" onClick={() => onSay(item.name)} aria-label={`Hear the word ${item.name}`}>
            <span aria-hidden="true">{item.picture}</span>
            <b>{item.name}</b>
          </button>
        ))}
      </div>
    </div>
  );
}

/** The title card's picture: the view from the book's own cover. */
export function KidsCoverScene({ slug }) {
  const art = STORY_ART[slug];
  if (!art) return <KidsScene scene={{ place: 'forest', night: false, characters: [] }} />;
  return (
    <div className="kids__scene" style={{ background: `linear-gradient(${art.sky[0]}, ${art.sky[1]})` }}>
      <svg viewBox="46 160 208 236" preserveAspectRatio="xMidYMax slice" aria-hidden="true">{art.scene}</svg>
    </div>
  );
}
