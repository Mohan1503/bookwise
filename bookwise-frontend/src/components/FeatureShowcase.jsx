import { lazy, Suspense, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Blocks, FileText, Flame, Headphones, Languages, LockKeyhole, Pause, Sparkles, Trees } from 'lucide-react';
import { backgroundSrc, SCENERY } from '../reader/scenery';
import './KidsStory.css';
import './FeatureShowcase.css';

// Only fetched when someone opens the Kids mode preview: it brings the story drawings with it.
const KidsScene = lazy(() => import('./KidsScene'));

const SCENES = ['mirror-lake', 'ocean-waves', 'forest-waterfall', 'pink-blossom', 'snowy-peaks']
  .map((id) => SCENERY.find((item) => item.id === id));

const OPENING = [
  'It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.',
  'However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered as the rightful property of some one or other of their daughters.',
];

function Page({ children }) {
  return (
    <div className="showcase__page">
      <span className="showcase__book">Pride and Prejudice</span>
      <strong className="showcase__chapter">Chapter 1</strong>
      {children}
    </div>
  );
}

function ScenePreview() {
  const [scene, setScene] = useState(SCENES[0]);
  return (
    <div className="showcase__scene" style={{ backgroundImage: `url("${backgroundSrc(scene)}")` }}>
      <Page>{OPENING.map((sentence) => <p key={sentence}>{sentence}</p>)}</Page>
      <div className="showcase__swatches" role="group" aria-label="Try a background">
        {SCENES.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-label={item.name}
            aria-pressed={item === scene}
            style={{ backgroundImage: `url("${backgroundSrc(item, { small: true })}")` }}
            onClick={() => setScene(item)}
          />
        ))}
      </div>
    </div>
  );
}

function ListenPreview() {
  return (
    <div className="showcase__scene" style={{ backgroundImage: `url("${backgroundSrc(SCENES[1])}")` }}>
      <Page>
        <p><mark>{OPENING[0]}</mark></p>
        <p>{OPENING[1]}</p>
      </Page>
      <div className="showcase__player" aria-hidden="true">
        <span className="showcase__pause"><Pause size={18} /></span>
        <span className="showcase__wave">{[9, 17, 12, 22, 14, 19, 8, 16, 21, 11].map((height, index) => <i key={index} style={{ height }} />)}</span>
        <span>1×</span>
      </div>
    </div>
  );
}

const KIDS_SCENE = {
  place: 'forest',
  night: false,
  characters: [{ name: 'Lion', picture: '🦁' }, { name: 'Mouse', picture: '🐭' }],
};

function KidsPreview() {
  return (
    <div className="showcase__kids">
      <Suspense fallback={<div />}><KidsScene scene={KIDS_SCENE} onSay={() => {}} /></Suspense>
      <p>The little mouse looked up at the big lion. &ldquo;One day, I will help you too!&rdquo;</p>
    </div>
  );
}

const OWN_FILES = [['Physics notes', 62], ['Family recipes', 100], ['Exam guide', 18]];

function OwnBooksPreview() {
  return (
    <div className="showcase__plain">
      <ul className="showcase__files">
        {OWN_FILES.map(([name, read]) => (
          <li key={name}>
            <FileText size={34} strokeWidth={1.4} aria-hidden="true" />
            <strong>{name}</strong>
            <i aria-hidden="true"><b style={{ width: `${read}%` }} /></i>
          </li>
        ))}
      </ul>
      <p className="showcase__private"><LockKeyhole size={17} aria-hidden="true" /> Only on your device</p>
    </div>
  );
}

function AskPreview() {
  return (
    <div className="showcase__plain">
      <p className="showcase__bubble showcase__bubble--reader">Why does Mr. Darcy write Elizabeth a letter?</p>
      <p className="showcase__bubble">
        To answer the two things she accused him of: parting Jane from Mr. Bingley <sup>1</sup>, and treating
        Mr. Wickham unfairly. He explains what Wickham really did <sup>2</sup>.
      </p>
      <p className="showcase__bubble showcase__bubble--reader">Quiz me on this book</p>
    </div>
  );
}

function TeluguPreview() {
  return (
    <div className="showcase__plain showcase__plain--telugu">
      <blockquote>{OPENING[0]}</blockquote>
      <p lang="te">ఆస్తిపాస్తులున్న అవివాహితుడికి భార్య తప్పకుండా కావాలనేది అందరూ ఒప్పుకునే సత్యం.</p>
    </div>
  );
}

// Pages read on each of the last 168 days, as an example.
const DAYS = Array.from({ length: 168 }, (_, day) => (day > 155 ? 2 + (day % 3) : (day * 7 + (day % 5) * 3) % 11 % 5));

function HabitPreview() {
  return (
    <div className="showcase__plain showcase__plain--habit">
      <div className="showcase__streak">
        <span aria-hidden="true"><Flame size={28} /></span>
        <strong>12-day streak</strong>
        <small>Example</small>
      </div>
      <div className="showcase__goal">
        <span>7 of 12 books this year</span>
        <i aria-hidden="true"><b /></i>
      </div>
      <div className="showcase__days" aria-hidden="true">
        {DAYS.map((level, day) => <i key={day} data-level={level} />)}
      </div>
    </div>
  );
}

const FEATURES = [
  {
    id: 'scenes', icon: Trees, name: 'Nature backgrounds', Preview: ScenePreview,
    text: `Put a lake, a forest or the sea behind your page. There are ${SCENERY.length} to choose from, with light, sepia and night pages.`,
    link: { to: '/books', label: 'Find a book to read' },
  },
  {
    id: 'listen', icon: Headphones, name: 'Listen', Preview: ListenPreview,
    text: 'Rest your eyes and have the page read aloud. Choose a voice and a speed you like.',
    link: { to: '/books', label: 'Find a book to hear' },
  },
  {
    id: 'own', icon: FileText, name: 'Your own PDFs', Preview: OwnBooksPreview,
    text: 'Add a PDF you already have and read it here like a real book. It stays on your device, and only you can see it.',
    link: { to: '/my-books', label: 'Add your PDF' },
  },
  {
    id: 'kids', icon: Blocks, name: 'Kids mode', Preview: KidsPreview,
    text: 'Stories become picture cards with big words and friendly characters, and can be read aloud.',
    link: { to: '/stories', label: 'See the stories' },
  },
  {
    id: 'ask', icon: Sparkles, name: 'Ask the AI', Preview: AskPreview,
    text: 'Ask about a character or a scene. The answer comes from the book, with links to its pages.',
    link: { to: '/ai-reader', label: 'Open the AI Reader' },
  },
  {
    id: 'telugu', icon: Languages, name: 'Help in Telugu', Preview: TeluguPreview,
    text: 'Select a difficult passage to have it rewritten in simple words, explained or translated into Telugu.',
    link: { to: '/books', label: 'Find a book to read' },
  },
  {
    id: 'habit', icon: Flame, name: 'Streaks and goals', Preview: HabitPreview,
    text: 'See the days you read, keep your streak going and set a goal for the year.',
    link: { to: '/profile', label: 'Start your streak' },
  },
];

const ALSO = ['Pages that turn like paper', 'Bookmarks and highlights', 'Your page saved on every device', 'Wishlist', 'Reviews from real readers'];

/** What Bookoleaf can do, as small previews. It needs no data, so it shows while the server wakes. */
export default function FeatureShowcase() {
  const [openId, setOpenId] = useState(FEATURES[0].id);
  const tabs = useRef(null);
  const open = FEATURES.find((feature) => feature.id === openId);

  function handleKeys(event) {
    const index = FEATURES.indexOf(open);
    const next = {
      ArrowDown: index + 1, ArrowRight: index + 1, ArrowUp: index - 1, ArrowLeft: index - 1, Home: 0, End: FEATURES.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const { id } = FEATURES[(next + FEATURES.length) % FEATURES.length];
    setOpenId(id);
    tabs.current.querySelector(`#feature-${id}`).focus();
  }

  return (
    <section className="section showcase" aria-labelledby="showcase-title">
      <div className="container">
        <div className="showcase__head">
          <h2 className="section-title" id="showcase-title">More than a page of text</h2>
          <p className="section-subtitle">Choose one to see it. You can read a whole book without signing up, and an account is free.</p>
        </div>

        <div className="showcase__body">
          <div className="showcase__tabs" role="tablist" aria-label="Features" ref={tabs} onKeyDown={handleKeys}>
            {FEATURES.map(({ id, icon: Icon, name }) => (
              <button
                key={id}
                id={`feature-${id}`}
                type="button"
                role="tab"
                aria-selected={id === openId}
                aria-controls="feature-preview"
                tabIndex={id === openId ? 0 : -1}
                onClick={() => setOpenId(id)}
              >
                <Icon size={20} aria-hidden="true" />
                {name}
              </button>
            ))}
          </div>

          <div className="showcase__panel" id="feature-preview" role="tabpanel" aria-labelledby={`feature-${openId}`}>
            <div className="showcase__stage"><open.Preview /></div>
            <div className="showcase__caption">
              <p>{open.text}</p>
              <Link to={open.link.to} className="btn btn--secondary">
                {open.link.label} <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        <ul className="showcase__also" aria-label="Also included">
          {ALSO.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </div>
    </section>
  );
}
