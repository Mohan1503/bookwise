/**
 * Kids mode: a story as picture-book cards. Each card has a few sentences and a scene made
 * from the words on it: the animals and people it names, and where it takes place.
 */
const WORDS_PER_CARD = 42;

// [words in the story, picture, what tapping it says]
const CHARACTERS = [
  [/\bmonkeys?\b/i, '🐒', 'monkey'],
  [/\bcrocodiles?\b/i, '🐊', 'crocodile'],
  [/\b(?:lions?|lioness)\b/i, '🦁', 'lion'],
  [/\b(?:tigers?|tigress)\b/i, '🐅', 'tiger'],
  [/\belephants?\b/i, '🐘', 'elephant'],
  [/\b(?:turtles?|tortoises?)\b/i, '🐢', 'turtle'],
  [/\b(?:deer|stags?|antelopes?)\b/i, '🦌', 'deer'],
  [/\b(?:rabbits?|hares?)\b/i, '🐇', 'rabbit'],
  [/\b(?:fox|foxes|jackals?)\b/i, '🦊', 'fox'],
  [/\b(?:wolf|wolves)\b/i, '🐺', 'wolf'],
  [/\bbears?\b(?= (?:was|were|said|came|and|ran|had)\b)/i, '🐻', 'bear'],
  [/\b(?:ox|oxen|bullocks?|bulls?|buffalo(?:es)?)\b/i, '🐂', 'ox'],
  [/\b(?:cows?|calf|calves)\b/i, '🐄', 'cow'],
  [/\bgoats?\b/i, '🐐', 'goat'],
  [/\b(?:sheep|lambs?)\b/i, '🐑', 'sheep'],
  [/\b(?:horses?|pony|ponies|colts?)\b/i, '🐎', 'horse'],
  [/\b(?:donkeys?|asses)\b/i, '🐴', 'donkey'],
  [/\bcamels?\b/i, '🐪', 'camel'],
  [/\bpigs?\b/i, '🐖', 'pig'],
  [/\bdogs?\b/i, '🐕', 'dog'],
  [/\b(?:cats?|kittens?)\b/i, '🐈', 'cat'],
  [/\b(?:mouse|mice|rats?)\b/i, '🐁', 'mouse'],
  [/\bsquirrels?\b/i, '🐿️', 'squirrel'],
  [/\b(?:snakes?|serpents?|cobras?)\b/i, '🐍', 'snake'],
  [/\blizards?\b/i, '🦎', 'lizard'],
  [/\bfrogs?\b/i, '🐸', 'frog'],
  [/\b(?:fish|fishes)\b/i, '🐟', 'fish'],
  [/\bcrabs?\b/i, '🦀', 'crab'],
  [/\b(?:swan|swans|goose|geese)\b/i, '🦢', 'swan'],
  [/\bpeacocks?\b/i, '🦚', 'peacock'],
  [/\bparrots?\b/i, '🦜', 'parrot'],
  [/\bowls?\b/i, '🦉', 'owl'],
  [/\b(?:hen|hens|rooster|cocks?)\b/i, '🐓', 'rooster'],
  [/\bducks?\b/i, '🦆', 'duck'],
  [/\b(?:crows?|ravens?)\b/i, '🐦', 'crow'],
  [/\b(?:birds?|sparrows?|thrush(?:es)?|quails?|woodpeckers?|partridges?|pigeons?|cranes?)\b/i, '🐦', 'bird'],
  [/\b(?:bees?)\b/i, '🐝', 'bee'],
  [/\bants?\b/i, '🐜', 'ant'],
  [/\b(?:kings?|rajah?s?)\b/i, '🤴', 'king'],
  [/\bprinces?\b/i, '🤴', 'prince'],
  [/\b(?:queens?|ranis?)\b/i, '👸', 'queen'],
  [/\bprincess(?:es)?\b/i, '👸', 'princess'],
  [/\b(?:old woman|grandmother)\b/i, '👵', 'grandmother'],
  [/\b(?:old man|grandfather)\b/i, '👴', 'grandfather'],
  [/\bgirls?\b/i, '👧', 'girl'],
  [/\bboys?\b/i, '👦', 'boy'],
  [/\b(?:merchants?|peddlers?|traders?)\b/i, '👳', 'merchant'],
  [/\bfarmers?\b/i, '👨‍🌾', 'farmer'],
  [/\bmango(?:es|s)?\b/i, '🥭', 'mango'],
];

const PLACES = [
  ['water', /\b(?:rivers?|sea|ocean|lakes?|ponds?|stream|shore|boats?|ship)\b/i],
  ['palace', /\b(?:palace|castle|throne)\b/i],
  ['village', /\b(?:village|house|hut|town|farm|cottage)\b/i],
  ['forest', /\b(?:forest|jungle|woods?|trees?)\b/i],
];
const NIGHT = /\b(?:night|midnight|moon|moonlight|stars)\b/i;
const DAY = /\b(?:morning|day|dawn|sun|sunrise|noon)\b/i;
const MAX_CHARACTERS = 4;

const wordCount = (text) => text.split(/\s+/).length;

function charactersIn(text) {
  return CHARACTERS
    .map(([pattern, picture, name]) => ({ at: text.search(pattern), picture, name }))
    .filter((item) => item.at >= 0)
    .sort((a, b) => a.at - b.at)
    .slice(0, MAX_CHARACTERS)
    .map(({ picture, name }) => ({ picture, name }));
}

/**
 * The cards of a story: a title card, the story a few sentences at a time, and an end card.
 * `layout` comes from the story reader ({ sentences, title, blocks }).
 */
export function kidsCards(layout) {
  const cards = [];
  let groups = [];
  let words = 0;
  let scene = { place: 'forest', night: false, characters: [] };

  const flush = () => {
    if (!groups.length) return;
    const parts = groups.flatMap((group) => group.lines?.flat() ?? group.parts);
    const text = parts.map((part) => part.text).join(' ');
    const found = charactersIn(text);
    scene = {
      place: PLACES.find(([, pattern]) => pattern.test(text))?.[0] ?? scene.place,
      night: NIGHT.test(text) || (scene.night && !DAY.test(text)),
      // Nobody new on this card: whoever was here stays in the picture.
      characters: found.length ? found : scene.characters,
    };
    cards.push({ type: 'story', groups, words, scene, first: parts[0].i, last: parts[parts.length - 1].i });
    groups = [];
    words = 0;
  };

  for (const block of layout.blocks) {
    if (block.type === 'break') {
      flush();
    } else if (block.type === 'verse') {
      const count = block.lines.flat().reduce((total, part) => total + wordCount(part.text), 0);
      if (words && words + count > WORDS_PER_CARD) flush();
      if (block.lines.flat().length) groups.push({ type: 'verse', lines: block.lines });
      words += count;
    } else {
      if (block.type === 'h') flush();
      let group = null;
      for (const part of block.parts) {
        const count = wordCount(part.text);
        // “Who is there?” / asked the Crocodile: the second half stays with the first.
        const continues = group && /^[a-z]/.test(part.text);
        if (words && words + count > WORDS_PER_CARD && !continues) {
          flush();
          group = null;
        }
        if (!group) {
          group = { type: block.type, parts: [] };
          groups.push(group);
        }
        group.parts.push(part);
        words += count;
      }
    }
  }
  flush();
  return [{ type: 'title', first: 0, last: 0 }, ...cards, { type: 'end', first: -1, last: -1 }];
}

/** The card showing a sentence. */
export function cardOf(cards, sentence) {
  return Math.max(0, cards.findIndex((card) => sentence >= card.first && sentence <= card.last));
}
