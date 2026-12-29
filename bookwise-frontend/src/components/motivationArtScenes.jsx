// Cover pictures for the self-motivation books, by book slug. Each one fills the whole cover
// (300 x 420); the title and author sit in the sky above about y 200. See PosterArt in StoryArt.jsx.

const range = (count) => Array.from({ length: count }, (_, index) => index);

const pine = (x, y, height, fill) => (
  <g key={`${x}-${y}`} fill={fill} transform={`translate(${x} ${y}) scale(${height / 100})`}>
    <path d="M-3 0h6v-20h-6Z" />
    <path d="M0-100 17-66H9L25-40H13L31-12H-31L-13-40H-25L-9-66H-17Z" />
  </g>
);

const diamond = (x, y, size, turn = 0) => (
  <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
    <path d="M-10-7H10L16 0 0 17-16 0Z" fill="#dff6fb" />
    <path d="M-10-7-5 0-16 0ZM10-7 16 0H5Z" fill="#9fdcec" />
    <path d="M-5 0H5L0 17Z" fill="#b9e9f3" />
    <path d="M5 0H16L0 17Z" fill="#7cc6dc" />
  </g>
);

const daisy = (x, y, size) => (
  <g key={`${x}-${y}`}>
    <path d={`M${x} ${y}Q${x + 5} ${(y + 430) / 2} ${x - 2} 430`} stroke="#2f7a3f" strokeWidth={size * 0.2} fill="none" />
    <g transform={`translate(${x} ${y})`}>
      {range(12).map((petal) => (
        <ellipse key={petal} cy={-size * 0.72} rx={size * 0.19} ry={size * 0.42} fill="#fffdf5" transform={`rotate(${petal * 30})`} />
      ))}
      <circle r={size * 0.36} fill="#f2a71b" />
    </g>
  </g>
);

export const MOTIVATION_ART = {
  // A young tree whose fruit is gold.
  'the-science-of-getting-rich': {
    poster: true, sky: ['#0f4a3a', '#2f8a5b'], ink: '#fff3cf', lines: ['The Science', 'of Getting', 'Rich'],
    scene: (
      <>
        <circle cx="205" cy="292" r="92" fill="#f6cf62" opacity="0.28" />
        <path d="M0 366Q150 326 300 366V420H0Z" fill="#0b3328" />
        <g fill="none" stroke="#0b3328" strokeLinecap="round">
          <path d="M205 360Q199 312 206 250" strokeWidth="9" />
          <path d="M204 322Q176 308 160 284M204 300Q232 290 250 266M206 276Q186 260 180 238M206 268Q222 250 226 228" strokeWidth="5" />
        </g>
        <g fill="#8fd07a">
          {[[150, 272, -40], [174, 296, -70], [168, 232, -20], [196, 226, 5], [232, 216, 25], [258, 254, 45], [240, 286, 80], [206, 246, 0], [186, 262, -50], [226, 254, 60]].map(([x, y, turn]) => (
            <path key={`${x}-${y}`} d="M0 14Q-13-2 0-18Q13-2 0 14Z" transform={`translate(${x} ${y}) rotate(${turn})`} />
          ))}
        </g>
        <g fill="#f7c93f" stroke="#c98f12" strokeWidth="2">
          {[[158, 300], [184, 280], [222, 236], [250, 278], [180, 246], [214, 288]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="8.5" />)}
        </g>
      </>
    ),
  },

  // Steps cut by hand, climbing to the light.
  'self-help': {
    poster: true, sky: ['#f7e3b5', '#ee9a5a'], ink: '#4a1f16', lines: ['Self-Help'], size: 42,
    scene: (
      <>
        <circle cx="236" cy="182" r="38" fill="#fff6d8" />
        {range(7).map((step) => (
          <g key={step}>
            <rect x={step * 43} y={384 - step * 29} width="300" height="260" fill={step % 2 ? '#7d3123' : '#8f3b29'} />
            <rect x={step * 43} y={384 - step * 29} width="300" height="6" fill="#f3b27a" />
          </g>
        ))}
        <g transform="translate(76 334) rotate(-28)">
          <rect x="-4" y="-48" width="8" height="66" rx="3" fill="#f0d3a0" />
          <rect x="-19" y="-62" width="38" height="17" rx="3" fill="#3b2a2a" />
        </g>
      </>
    ),
  },

  // The path to the flag.
  'how-to-succeed': {
    poster: true, sky: ['#17386b', '#6fa9d8'], ink: '#ffffff', lines: ['How to', 'Succeed'], size: 40,
    scene: (
      <>
        <path d="M-10 420 84 262 130 318 196 190 320 420Z" fill="#244f7c" />
        <path d="M196 190 171 239 185 232 196 246 207 230 222 238Z" fill="#fff" />
        <path d="M84 262 67 291 80 286 88 296 99 281Z" fill="#dcebf7" />
        <path d="M0 382Q90 340 180 372T300 356V420H0Z" fill="#12304f" />
        <path d="M112 420Q190 388 152 366T214 330Q236 312 200 298T206 266Q212 254 197 246" fill="none" stroke="#ffd45c" strokeWidth="5" strokeLinecap="round" strokeDasharray="1 10" />
        <path d="M196 192V146" stroke="#fff" strokeWidth="3" />
        <path d="M197 147Q214 140 234 151 214 157 197 169Z" fill="#f0503c" />
      </>
    ),
  },

  // Daisies turned to a wide-awake sun.
  'cheerfulness-as-a-life-power': {
    poster: true, sky: ['#ffd84d', '#ffb02e'], ink: '#5a2a00', lines: ['Cheerfulness', 'as a Life', 'Power'], size: 33,
    scene: (
      <>
        <g fill="#fff0ad">
          {range(16).map((ray) => <path key={ray} d="M-5-66 0-112 5-66Z" transform={`translate(150 292) rotate(${ray * 22.5})`} />)}
          <circle cx="150" cy="292" r="58" />
        </g>
        <path d="M0 348Q80 326 150 344T300 334V420H0Z" fill="#5fae4b" />
        {[[40, 330, 27], [98, 356, 23], [152, 338, 30], [212, 360, 24], [262, 326, 28]].map(([x, y, size]) => daisy(x, y, size))}
      </>
    ),
  },

  // One clock, half day and half night.
  'how-to-live-on-24-hours-a-day': {
    poster: true, sky: ['#f4efe2', '#e2d9c0'], ink: '#1d2b45', lines: ['How to Live', 'on 24 Hours', 'a Day'], size: 32,
    scene: (
      <>
        <circle cx="150" cy="292" r="106" fill="#1d2b45" />
        <path d="M150 196A96 96 0 0 0 150 388Z" fill="#f7b733" />
        <path d="M150 196A96 96 0 0 1 150 388Z" fill="#31497a" />
        <circle cx="103" cy="292" r="17" fill="#fff3c4" />
        <path d="M205 274A19 19 0 1 0 214 303 23 23 0 0 1 205 274Z" fill="#f4efe2" />
        <g fill="#f4efe2"><circle cx="180" cy="244" r="2.5" /><circle cx="176" cy="336" r="2" /><circle cx="214" cy="336" r="2.5" /></g>
        {range(24).map((hour) => (
          <path key={hour} d={hour % 6 ? 'M0-94V-87' : 'M0-94V-80'} stroke={hour < 12 ? '#f4efe2' : '#1d2b45'} strokeWidth={hour % 6 ? 2 : 4} transform={`translate(150 292) rotate(${hour * 15 + 0.01})`} />
        ))}
        <path d="M150 292V222M150 292 188 314" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
        <circle cx="150" cy="292" r="7" fill="#fff" />
      </>
    ),
  },

  // Diamonds in the furrows of an ordinary field.
  'acres-of-diamonds': {
    poster: true, sky: ['#f9d9a8', '#f3a76f'], ink: '#4b2413', lines: ['Acres of', 'Diamonds'], size: 40,
    scene: (
      <>
        <circle cx="226" cy="206" r="26" fill="#fff3d1" />
        <path d="M0 252Q90 222 190 244T300 234V300H0Z" fill="#b98a3f" />
        <g><rect x="52" y="216" width="42" height="28" fill="#fbe7c6" /><path d="M46 218 73 196 100 218Z" fill="#9c3b22" /><rect x="67" y="226" width="11" height="18" fill="#6b2a17" /></g>
        <path d="M0 262Q150 240 300 258V420H0Z" fill="#6b3a1e" />
        <g fill="none" stroke="#8d5430" strokeWidth="7">
          <path d="M136 254Q90 320 0 372M144 253Q120 330 60 424M150 253V424M157 253Q182 330 240 424M165 254Q214 320 300 372" />
        </g>
        {diamond(150, 340, 1.7)}
        {[[82, 312, 0.8, -14], [216, 306, 0.75, 12], [46, 374, 1.1, 10], [252, 370, 1.15, -10], [128, 284, 0.5, 8], [178, 280, 0.45, -8]].map((item) => diamond(...item))}
      </>
    ),
  },

  // A single steady flame.
  'the-power-of-concentration': {
    poster: true, sky: ['#241a4d', '#4a2f7d'], ink: '#ffe9c7', lines: ['The Power of', 'Concentration'], size: 34,
    scene: (
      <>
        {[128, 98, 70, 44].map((radius, index) => <circle key={radius} cx="150" cy="268" r={radius} fill="#ffb347" opacity={0.07 + index * 0.05} />)}
        <path d="M0 384H300V420H0Z" fill="#171033" />
        <path d="M150 218Q178 262 166 284 160 298 150 298 140 298 134 284 122 262 150 218Z" fill="#ffc94d" />
        <path d="M150 250Q163 274 157 287 154 294 150 294 146 294 143 287 137 274 150 250Z" fill="#fff7dc" />
        <path d="M150 292V308" stroke="#171033" strokeWidth="3" />
        <path d="M130 306H170V384H130Z" fill="#fbeed6" />
        <path d="M130 306H170V318Q162 334 156 319 148 316 144 330 138 340 130 322Z" fill="#fff" />
        <ellipse cx="150" cy="385" rx="42" ry="8" fill="#c98c3b" />
      </>
    ),
  },

  // The kite, the key and the storm.
  'the-autobiography-of-benjamin-franklin': {
    poster: true, sky: ['#26374c', '#6d8699'], ink: '#fdf1d6', lines: ['The', 'Autobiography', 'of Benjamin', 'Franklin'], size: 30,
    scene: (
      <>
        <g fill="#1b293a"><ellipse cx="238" cy="236" rx="74" ry="24" /><ellipse cx="282" cy="214" rx="54" ry="28" /></g>
        <path d="M250 250 228 296H244L226 344 270 284H252L268 250Z" fill="#ffd74a" />
        <g transform="translate(96 262) rotate(-24)">
          <path d="M0-48 34 0 0 58-34 0Z" fill="#e04e39" /><path d="M0-48 34 0H-34Z" fill="#f6eadb" />
          <path d="M0-48V58M-34 0H34" stroke="#3a2a22" strokeWidth="2" />
        </g>
        <path d="M120 315Q150 352 126 378T152 430" fill="none" stroke="#fdf1d6" strokeWidth="2" />
        <g transform="translate(136 352)" fill="none" stroke="#f2b632" strokeWidth="4"><circle r="8" /><path d="M0 8V32M0 24H8M0 31H8" /></g>
        <path d="M0 398Q80 376 160 392T300 384V420H0Z" fill="#16222f" />
      </>
    ),
  },

  // A calm temple on a rock in a rough sea.
  'the-enchiridion': {
    poster: true, sky: ['#e9f1ee', '#9cc7c9'], ink: '#123b45', lines: ['The', 'Enchiridion'], size: 38,
    scene: (
      <>
        <circle cx="78" cy="220" r="28" fill="#fff" opacity="0.8" />
        <path d="M86 372 116 300Q170 282 226 300L262 372Z" fill="#5c5148" />
        <g fill="#fffaf0">
          <path d="M112 222 171 188 230 222Z" /><rect x="116" y="225" width="110" height="9" />
          {range(5).map((column) => <rect key={column} x={122 + column * 22} y="236" width="10" height="52" />)}
          <rect x="112" y="289" width="118" height="7" /><rect x="106" y="297" width="130" height="7" />
        </g>
        <path d="M0 352Q24 324 50 350T102 348 154 350 206 348 258 350 310 346V420H0Z" fill="#2f7f8c" />
        <path d="M0 374Q30 350 60 374T120 374 180 374 240 374 300 374V420H0Z" fill="#1b5f6e" />
        <path d="M0 398Q24 380 50 398T100 398 150 398 200 398 250 398 300 398V420H0Z" fill="#123b45" />
        <g fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round"><path d="M14 346Q28 332 42 344M218 343Q232 334 246 343M76 370Q90 358 106 370" /></g>
      </>
    ),
  },

  // The house by the pond.
  walden: {
    poster: true, sky: ['#fbe9c9', '#c9dcb4'], ink: '#1f3b2a', lines: ['Walden'], size: 48,
    scene: (
      <>
        <circle cx="222" cy="172" r="27" fill="#fffaf0" />
        <path d="M0 268Q70 226 150 256T300 240V310H0Z" fill="#86a874" />
        {[[22, 306, 128], [58, 308, 96], [256, 306, 118], [286, 308, 140], [222, 306, 78]].map(([x, y, height]) => pine(x, y, height, '#1f4a33'))}
        <rect x="112" y="262" width="74" height="44" fill="#9a6a41" />
        <path d="M112 273H186M112 284H186M112 295H186" stroke="#7b5130" strokeWidth="2" />
        <path d="M102 266 149 230 196 266Z" fill="#53372a" /><rect x="168" y="228" width="10" height="24" fill="#7d4a3a" />
        <rect x="122" y="276" width="17" height="15" fill="#ffd977" /><rect x="153" y="274" width="17" height="32" fill="#53372a" />
        <path d="M0 306H300V420H0Z" fill="#5d94a0" />
        <g opacity="0.35">
          <path d="M112 308H186V340H112Z" fill="#53372a" /><path d="M102 338H196L149 366Z" fill="#53372a" />
          <path d="M4 308H40L22 404ZM238 308H274L256 392ZM270 308H300V400Z" fill="#1f4a33" />
        </g>
        <g stroke="#e9f4ee" strokeWidth="3" strokeLinecap="round"><path d="M40 344H92M196 356H262M96 384H176M212 398H270M24 396H58" /></g>
      </>
    ),
  },
};
