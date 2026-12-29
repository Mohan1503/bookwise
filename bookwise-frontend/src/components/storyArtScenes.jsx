// Cover drawings for Bookoleaf's own story collections (and novels without a published cover), by book slug.
// Each scene is drawn inside the window of StoryArt.jsx: about x 46-254, y 160-392.

import { MOTIVATION_ART } from './motivationArtScenes';

const stars = (points, fill = '#ffe9b8') => points.map(([x, y, r = 1.4]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={fill} />);

const blossoms = (points, fill, heart, size = 6) => points.map(([x, y]) => (
  <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
    {[0, 72, 144, 216, 288].map((turn) => (
      <circle key={turn} cy={-size * 0.62} r={size * 0.55} fill={fill} transform={`rotate(${turn})`} />
    ))}
    <circle r={size * 0.36} fill={heart} />
  </g>
));

const palm = (x, y, height, fill) => (
  <g key={x} transform={`translate(${x} ${y})`}>
    <path d={`M-3 0Q4 ${-height / 2} 0 ${-height}L4 ${-height}Q9 ${-height / 2} 5 0Z`} fill={fill} />
    {[-160, -125, -90, -55, -20, 15, 195].map((turn) => (
      <path key={turn} d="M0 0Q18 -13 38 3Q18 -4 0 0Z" fill={fill} transform={`translate(2 ${-height}) rotate(${turn})`} />
    ))}
  </g>
);

const wheat = (x, y, height, lean) => (
  <g key={x} transform={`translate(${x} ${y}) rotate(${lean})`}>
    <path d={`M0 0V${-height}`} stroke="#8a5a12" strokeWidth="2" />
    {[0, 1, 2, 3, 4].map((row) => (
      <g key={row} fill="#f7c948" stroke="#a86f12" strokeWidth="0.6" transform={`translate(0 ${-height + row * 9})`}>
        <ellipse cx="-4" rx="3" ry="6.5" transform="rotate(-24)" />
        <ellipse cx="4" rx="3" ry="6.5" transform="rotate(24)" />
      </g>
    ))}
    <ellipse cy={-height - 8} rx="3" ry="7" fill="#f7c948" stroke="#a86f12" strokeWidth="0.6" />
  </g>
);

export const STORY_ART = {
  ...MOTIVATION_ART,

  // The poison tree growing in the courtyard of Nagendra's house.
  'the-poison-tree': {
    base: '#3b2352', deep: '#1b0f2c', accent: '#e9b65a', sky: ['#f3a76b', '#8c3f6b'],
    lines: ['The', 'Poison Tree'],
    scene: (
      <>
        <circle cx="206" cy="232" r="21" fill="#ffe3b0" />
        <g fill="#5a2a55">
          <rect x="40" y="318" width="70" height="60" /><rect x="196" y="318" width="70" height="60" />
          <path d="M40 318h74v-7H40ZM192 318h74v-7h-74Z" />
        </g>
        <g fill="#f8c25c">
          <path d="M58 360v-20q7-10 14 0v20ZM84 360v-20q7-10 14 0v20ZM208 360v-20q7-10 14 0v20ZM234 360v-20q7-10 14 0v20Z" />
        </g>
        <path d="M40 368Q150 346 260 368V400H40Z" fill="#2a1436" />
        <g fill="none" stroke="#1d0f22" strokeLinecap="round">
          <path d="M150 372Q142 334 152 298" strokeWidth="14" />
          <path d="M150 326Q122 306 100 296M152 316Q180 298 204 292M152 302Q136 272 118 252M153 300Q164 268 184 250M152 300Q152 264 150 236" strokeWidth="6" />
          <path d="M146 368Q128 372 112 382M154 368Q172 372 190 382" strokeWidth="5" />
        </g>
        <g fill="#2f6b4a">
          {[[100, 290, 24], [120, 252, 26], [150, 234, 28], [184, 250, 26], [204, 288, 23], [150, 270, 26], [126, 280, 20], [178, 278, 20]].map(([x, y, r]) => (
            <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={r} ry={r * 0.72} />
          ))}
        </g>
        {blossoms([[94, 284], [118, 246], [146, 226], [178, 240], [206, 282], [158, 262], [130, 274], [184, 272]], '#e2466b', '#ffe08a', 7)}
        <g fill="#b0182f">
          {[[106, 304], [136, 252], [168, 246], [198, 302], [150, 286], [122, 294]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="5" />)}
        </g>
      </>
    ),
  },

  // The monkey who crossed the river on the crocodile's back.
  'jataka-tales': {
    base: '#12706a', deep: '#0a3f44', accent: '#f6c453', sky: ['#ffd98a', '#f59e5b'],
    lines: ['Jataka Tales'],
    scene: (
      <>
        <circle cx="196" cy="246" r="27" fill="#fff1c4" />
        <path d="M40 300Q90 272 140 296T260 288V340H40Z" fill="#3f8f6b" />
        <rect x="40" y="326" width="220" height="74" fill="#1c7f8c" />
        <g fill="none" stroke="#8fd6cf" strokeWidth="2" strokeLinecap="round">
          <path d="M58 372q10-6 20 0t20 0M160 380q10-6 20 0t20 0M206 362q9-5 18 0" />
        </g>
        <path d="M62 346Q84 334 102 338Q142 322 186 336Q214 340 246 354Q212 360 184 358H96Q76 358 62 352Z" fill="#2f5d34" />
        <path d="M112 334l6-9 6 7 7-9 6 7 8-9 6 9 8-7 5 9 8-5 4 8Z" fill="#24492a" />
        <path d="M64 351H102" stroke="#fff6e3" strokeWidth="2.4" strokeDasharray="3 3" />
        <circle cx="98" cy="337" r="5.5" fill="#2f5d34" /><circle cx="97" cy="336" r="2.2" fill="#ffe08a" />
        <g fill="#6b3a1e">
          <path d="M160 325Q186 322 184 296Q183 284 192 286" fill="none" stroke="#6b3a1e" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="150" cy="310" rx="13" ry="17" />
          <circle cx="146" cy="285" r="13" /><circle cx="133" cy="283" r="4.5" /><circle cx="159" cy="283" r="4.5" />
          <path d="M140 305Q124 304 122 290" fill="none" stroke="#6b3a1e" strokeWidth="5" strokeLinecap="round" />
        </g>
        <ellipse cx="144" cy="288" rx="8.5" ry="7.5" fill="#f0c08d" />
        <circle cx="141" cy="285" r="1.5" fill="#2b1608" /><circle cx="148" cy="285" r="1.5" fill="#2b1608" />
        <path d="M141 291q3.500 3 7 0" fill="none" stroke="#2b1608" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="121" cy="284" r="6.5" fill="#d8432f" /><path d="M121 278q2-5 6-5" stroke="#2f5d34" strokeWidth="2" fill="none" />
      </>
    ),
  },

  // The Red-Bud Tree.
  'more-jataka-tales': {
    base: '#a63a2b', deep: '#5f1a22', accent: '#ffd27a', sky: ['#fff0cf', '#f9c98d'],
    lines: ['More', 'Jataka Tales'],
    scene: (
      <>
        <circle cx="96" cy="250" r="22" fill="#f08a4b" opacity="0.75" />
        <path d="M40 350Q100 326 160 344T260 338V400H40Z" fill="#6d8a3c" />
        <path d="M40 372Q120 352 260 370V400H40Z" fill="#4d6b2c" />
        <g fill="none" stroke="#4a2418" strokeLinecap="round">
          <path d="M152 362Q146 320 153 286" strokeWidth="13" />
          <path d="M152 312Q122 294 104 268M153 300Q184 284 202 256M153 290Q150 258 140 230M154 286Q168 258 172 232" strokeWidth="6" />
        </g>
        {blossoms([[104, 266], [90, 282], [84, 262], [112, 246], [126, 260], [122, 232], [140, 224], [142, 246], [158, 236], [172, 226], [178, 248], [192, 238], [206, 254], [194, 268], [216, 272], [164, 210], [140, 206], [110, 284], [176, 272], [158, 262]], '#d92f45', '#ffd27a', 11)}
        {blossoms([[92, 366], [196, 362], [214, 376], [124, 376]], '#d92f45', '#ffd27a', 5)}
      </>
    ),
  },

  // A palace under the stars.
  'indian-fairy-tales': {
    base: '#5b2a86', deep: '#2b1150', accent: '#f8c25c', sky: ['#1d1650', '#a4508f'],
    lines: ['Indian', 'Fairy Tales'],
    scene: (
      <>
        <path d="M194 214a19 19 0 1 0 17 28a16 16 0 1 1-17-28Z" fill="#ffe9b8" />
        {stars([[82, 232], [104, 216, 2], [128, 206], [150, 196, 2], [226, 262], [70, 262, 2], [172, 214], [232, 236, 2]])}
        <path d="M40 366Q150 340 260 366V400H40Z" fill="#2a1142" />
        <g fill="#f3d9c0">
          <rect x="106" y="304" width="88" height="66" />
          <rect x="66" y="292" width="20" height="78" /><rect x="214" y="292" width="20" height="78" />
          <rect x="86" y="326" width="128" height="44" />
        </g>
        <g fill="#e8a33d">
          <path d="M116 304C104 276 138 268 150 244C162 268 196 276 184 304Z" />
          <path d="M62 292C58 276 72 272 76 260C80 272 94 276 90 292Z" /><path d="M210 292C206 276 220 272 224 260C228 272 242 276 238 292Z" />
        </g>
        <g stroke="#e8a33d" strokeWidth="2"><path d="M150 246V232M76 262V251M224 262V251" /></g>
        <g fill="#5b2a86">
          <path d="M136 370V336Q136 324 150 314Q164 324 164 336V370Z" />
          <path d="M114 358V340q6-9 12 0V358ZM174 358V340q6-9 12 0V358ZM93 358V342q5-8 10 0V358ZM197 358V342q5-8 10 0V358ZM71 318V306q5-7 10 0V318ZM219 318V306q5-7 10 0V318Z" />
        </g>
        <path d="M143 370V340q7-10 14 0V370Z" fill="#ffd27a" />
      </>
    ),
  },

  'the-talking-thrush': {
    base: '#1f6b8f', deep: '#0d3450', accent: '#ffd166', sky: ['#d8f0e6', '#fbe7b2'],
    lines: ['The Talking', 'Thrush'],
    scene: (
      <>
        <g fill="none" stroke="#5a3420" strokeLinecap="round">
          <path d="M38 356Q110 330 170 338T262 306" strokeWidth="9" />
          <path d="M92 342Q82 314 90 292M206 330Q222 346 240 350M74 348Q72 368 86 382" strokeWidth="4" />
        </g>
        <g fill="#3f8f5b">
          {[[88, 306, -40], [94, 318, 30], [222, 342, 30], [232, 318, -30], [78, 366, 40], [186, 344, 60], [120, 344, 70]].map(([x, y, turn]) => (
            <path key={`${x}-${y}`} d="M0 0Q9 -10 22 0Q9 9 0 0Z" transform={`translate(${x} ${y}) rotate(${turn})`} />
          ))}
        </g>
        {blossoms([[90, 288], [242, 350], [88, 384], [66, 340], [238, 306]], '#ef6f8a', '#ffd166', 11)}
        <path d="M184 312L228 338L218 348L172 326Z" fill="#6b3f22" />
        <path d="M116 270Q120 244 146 246Q166 248 172 272Q194 290 192 320Q176 340 150 334Q122 326 120 296Q118 284 116 270Z" fill="#8a5530" />
        <path d="M118 280Q122 300 128 312Q138 330 158 334Q168 312 152 296Q138 282 118 280Z" fill="#fbe3b8" />
        <g fill="#6b3f22">{[[130, 296], [140, 304], [134, 310], [148, 314], [144, 324], [156, 324]].map(([x, y]) => <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="2" ry="3" />)}</g>
        <path d="M160 284Q196 292 196 328Q170 322 160 284Z" fill="#6b3f22" />
        <circle cx="135" cy="264" r="5" fill="#fff6e3" /><circle cx="134" cy="264" r="2.600" fill="#1b1206" />
        <path d="M118 262L96 256L117 270ZM117 273L100 277L119 279Z" fill="#f2a03d" />
        <g fill="none" stroke="#1f6b8f" strokeWidth="2.500" strokeLinecap="round"><path d="M88 252q-6 10 0 22M78 246q-9 16 0 34" /></g>
        <path d="M148 334V342M160 335V342" stroke="#f2a03d" strokeWidth="3" />
      </>
    ),
  },

  // Wheat at harvest, with the hills behind.
  'tales-of-the-punjab': {
    base: '#2f7046', deep: '#143a2a', accent: '#ffd35c', sky: ['#fcd37d', '#fdf0c8'],
    lines: ['Tales of', 'the Punjab'],
    scene: (
      <>
        <circle cx="150" cy="262" r="34" fill="#ef7d3b" />
        <path d="M40 320L84 278L116 306L156 270L196 308L222 284L262 320V400H40Z" fill="#7fae8f" />
        <path d="M40 330Q150 300 260 330V400H40Z" fill="#d9a032" />
        <path d="M40 352Q150 330 260 354V400H40Z" fill="#b97b1d" />
        <g fill="none" stroke="#3a2a18" strokeWidth="2.500" strokeLinecap="round"><path d="M96 234q7-7 12 0q5-7 12 0M178 222q6-6 10 0q4-6 10 0M192 246q5-5 8 0q3-5 8 0" /></g>
        {[[60, 398, 84, -8], [80, 398, 104, -4], [102, 398, 78, -6], [122, 398, 66, 2], [178, 398, 66, -2], [198, 398, 80, 5], [220, 398, 106, 4], [240, 398, 82, 8]].map((stalk) => wheat(...stalk))}
      </>
    ),
  },

  // A sailing boat on the Ganges.
  'folk-tales-of-bengal': {
    base: '#8f2f4a', deep: '#451328', accent: '#f9c46b', sky: ['#f7a072', '#fde2a8'],
    lines: ['Folk-Tales', 'of Bengal'],
    scene: (
      <>
        <circle cx="116" cy="284" r="30" fill="#fff0c0" />
        <path d="M40 322Q80 306 124 320H260V340H40Z" fill="#6a4a5e" />
        <rect x="40" y="330" width="220" height="70" fill="#a9485a" />
        <g stroke="#fbd49a" strokeWidth="2.500" strokeLinecap="round"><path d="M92 340H140M98 350H132M70 380H96M206 378H234M106 361H124" /></g>
        {palm(226, 336, 100, '#3a1a2c')}{palm(246, 338, 70, '#3a1a2c')}
        <path d="M148 346V240" stroke="#3a1a2c" strokeWidth="4" />
        <path d="M152 244Q206 268 194 330L152 334Z" fill="#fff3dc" /><path d="M152 266Q184 278 198 294L198 306Q178 294 152 290Z" fill="#d8432f" />
        <path d="M84 340Q92 368 122 372H178Q208 368 220 332Q192 350 150 350Q108 350 84 340Z" fill="#3a1a2c" />
        <path d="M104 350Q110 324 130 326Q146 328 144 352Z" fill="#c98b45" /><path d="M112 334H142M108 342H144" stroke="#8a5a28" strokeWidth="1.500" />
        <path d="M112 360H186" stroke="#f9c46b" strokeWidth="2" strokeDasharray="2 6" strokeLinecap="round" />
      </>
    ),
  },

  // A royal elephant.
  'old-deccan-days': {
    base: '#b5562a', deep: '#5e2414', accent: '#ffdb8a', sky: ['#f9d9a0', '#f2a65e'],
    lines: ['Old Deccan', 'Days'],
    scene: (
      <>
        <circle cx="206" cy="240" r="20" fill="#fff0c8" />
        <path d="M40 330L70 296H112L130 322L190 316L210 290H262V400H40Z" fill="#c9733f" />
        <path d="M40 364Q150 350 260 364V400H40Z" fill="#7a3a1e" />
        <g fill="#5b6478">
          <path d="M112 370V318Q112 284 154 284Q206 282 210 322V370H188V340H140V370Z" />
          <path d="M210 312Q222 328 216 346" fill="none" stroke="#5b6478" strokeWidth="4" strokeLinecap="round" />
          <circle cx="104" cy="300" r="25" />
          <path d="M84 302Q68 330 74 352Q78 366 92 360L90 350Q84 352 86 340Q92 328 104 318Z" />
        </g>
        <path d="M108 284Q138 282 134 310Q130 330 112 326Q104 306 108 284Z" fill="#464e61" />
        <circle cx="92" cy="298" r="2.600" fill="#1c1420" />
        <path d="M94 320Q82 334 66 330Q80 326 86 314Z" fill="#fff6e3" />
        <path d="M84 284Q104 268 122 282L104 300Z" fill="#c22f3d" /><circle cx="103" cy="288" r="3" fill="#ffdb8a" />
        <path d="M136 284H192V324Q164 334 136 324Z" fill="#c22f3d" /><path d="M136 318Q164 328 192 318" fill="none" stroke="#ffdb8a" strokeWidth="4" strokeDasharray="1 6" strokeLinecap="round" />
        <path d="M164 294l6 8-6 8-6-8Z" fill="#ffdb8a" />
        <g fill="#e7a93b"><rect x="142" y="268" width="44" height="16" rx="2" /><path d="M136 246Q142 224 164 216Q186 224 192 246Z" /></g>
        <path d="M144 246V270M184 246V270M164 216V207" stroke="#8a4a14" strokeWidth="3" />
        <g fill="#ffdb8a"><rect x="112" y="362" width="28" height="4" /><rect x="188" y="362" width="22" height="4" /></g>
      </>
    ),
  },

  // The sun over a southern temple tower.
  'tales-of-the-sun': {
    base: '#d9822b', deep: '#8c3512', accent: '#fff0b8', sky: ['#7a1f2e', '#e8622c'],
    lines: ['Tales of', 'the Sun'],
    scene: (
      <>
        <g transform="translate(150 270)">
          <g fill="#ffd257">{Array.from({ length: 16 }, (_, index) => <path key={index} d={index % 2 ? 'M-5 -50L0 -74L5 -50Z' : 'M-7 -50L0 -88L7 -50Z'} transform={`rotate(${index * 22.5})`} />)}</g>
          <circle r="50" fill="#ffc233" /><circle r="42" fill="none" stroke="#d9822b" strokeWidth="2" strokeDasharray="2 5" strokeLinecap="round" />
        </g>
        <g fill="#4a1420">
          <path d="M108 392L118 356H182L192 392ZM118 354L125 332H175L182 354ZM126 330L132 311H168L174 330ZM133 309L138 293H162L167 309Z" />
          <path d="M136 292Q150 274 164 292Z" /><path d="M142 284V273M150 281V268M158 284V273" stroke="#4a1420" strokeWidth="3" />
        </g>
        <g fill="#ffc233">
          <path d="M141 392V374q9-12 18 0V392Z" />
          {[[134, 343], [150, 343], [166, 343], [141, 321], [159, 321], [150, 301]].map(([x, y]) => <rect key={`${x}-${y}`} x={x - 3} y={y - 5} width="6" height="9" rx="3" />)}
        </g>
        {palm(72, 396, 74, '#4a1420')}{palm(226, 396, 84, '#4a1420')}
      </>
    ),
  },

  // A lamp in the window at dusk.
  'mashi-and-other-stories': {
    base: '#2b4a7d', deep: '#12213f', accent: '#f5c98a', sky: ['#16244a', '#4b4a80'],
    lines: ['Mashi and', 'Other Stories'],
    scene: (
      <>
        {stars([[84, 228], [112, 212, 2], [186, 214], [214, 232, 2], [226, 264], [72, 262, 2], [150, 200], [92, 288], [210, 294]])}
        <circle cx="150" cy="298" r="66" fill="#f5a742" opacity="0.14" /><circle cx="150" cy="300" r="46" fill="#f5a742" opacity="0.2" /><circle cx="150" cy="302" r="29" fill="#ffd27a" opacity="0.35" />
        <path d="M150 258Q174 292 164 314Q150 326 136 314Q126 292 150 258Z" fill="#f58a2c" />
        <path d="M150 280Q162 300 157 312Q150 319 143 312Q138 300 150 280Z" fill="#fff0b8" />
        <path d="M92 318Q150 336 208 318Q202 358 166 362H134Q98 358 92 318Z" fill="#b5502c" />
        <path d="M92 318Q150 336 208 318" fill="none" stroke="#f5c98a" strokeWidth="4" strokeLinecap="round" />
        <path d="M110 342Q150 354 190 342" fill="none" stroke="#f5c98a" strokeWidth="3" strokeDasharray="1 8" strokeLinecap="round" />
        <path d="M128 362H172L180 374H120Z" fill="#8a3a20" />
        <rect x="40" y="374" width="220" height="26" fill="#0e1830" />
        {blossoms([[80, 372], [222, 372], [98, 378], [204, 378]], '#f2a03d', '#d8432f', 9)}
      </>
    ),
  },

  // The Baital hanging from his tree.
  'vikram-and-the-vampire': {
    base: '#2c2a5e', deep: '#0f0d2b', accent: '#e9b45c', sky: ['#141238', '#4a3a7a'],
    lines: ['Vikram and', 'the Vampire'],
    scene: (
      <>
        <circle cx="164" cy="272" r="54" fill="#fbe3a0" /><circle cx="184" cy="258" r="8" fill="#ecc977" opacity="0.7" /><circle cx="190" cy="288" r="5" fill="#ecc977" opacity="0.7" />
        {stars([[90, 206], [226, 226, 2], [116, 200], [236, 268], [200, 206, 2]])}
        <path d="M40 366Q120 342 260 370V400H40Z" fill="#0c0a22" />
        <g fill="none" stroke="#0c0a22" strokeLinecap="round">
          <path d="M76 380Q92 316 76 256Q68 232 74 206" strokeWidth="17" />
          <path d="M80 268Q124 226 214 236M82 296Q106 286 116 270M76 240Q56 226 46 228" strokeWidth="7" />
          <path d="M150 234Q160 214 176 208M204 236Q222 234 234 246M118 246Q112 224 120 214M112 278Q124 280 130 274" strokeWidth="3.500" />
        </g>
        <g fill="#1c1430">
          <path d="M164 236V256M176 237V256" stroke="#1c1430" strokeWidth="4" />
          <path d="M160 254H180L182 298H158Z" />
          <path d="M160 258Q132 268 128 306Q138 298 144 308Q150 300 160 308ZM180 258Q208 268 212 306Q202 298 196 308Q190 300 180 308Z" />
          <circle cx="170" cy="308" r="12" /><path d="M160 314L156 328L168 319ZM180 314L184 328L172 319Z" />
        </g>
        <circle cx="166" cy="310" r="2.300" fill="#ff6a3d" /><circle cx="175" cy="310" r="2.300" fill="#ff6a3d" />
        <path d="M166 304l1.500-4 1.500 4ZM172 304l1.500-4 1.500 4Z" fill="#fff6e3" />
        <g fill="#0c0a22"><path d="M202 368l5-30q7-6 14 0l5 30Z" /><circle cx="214" cy="328" r="7" /><path d="M205 326q9-14 18 0Z" /><path d="M223 344l16-22" stroke="#e9b45c" strokeWidth="2.500" /></g>
      </>
    ),
  },
};
