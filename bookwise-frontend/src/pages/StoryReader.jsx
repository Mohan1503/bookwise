import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Blocks,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Headphones,
  Image as ImageIcon,
  List,
  Minus,
  Pause,
  Play,
  Plus,
  Square,
  Type,
  X,
} from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import useApiData from '../hooks/useApiData';
import { trackStory } from '../reader/activity';
import { turnSheet } from '../reader/pageTurn';
import { readStoryProgress, saveStoryProgress } from '../reader/storyProgress';
import { cardOf, kidsCards } from '../reader/kidsStory';
import { backgroundSrc } from '../reader/scenery';
import { useReadingBackground } from '../reader/useReadingBackground';
import { LISTEN_RATES, speechSupported, splitSentences, useListen, useVoices } from '../reader/useListen';
import { getStory, getStoryCollection } from '../services/api';
import KidsStory from '../components/KidsStory';
import Popover, { StudyActions } from '../components/SelectionMenu';
import StudyPanel from '../components/StudyPanel';
import ReadingBackgroundPicker from '../components/ReadingBackgroundPicker';
import ReaderTour from '../components/ReaderTour';
import { FreeBookNeedsAccount } from '../components/ReaderAccess';
import JoinPrompt, { JoinLinks } from '../components/JoinPrompt';
import { useAuth } from '../context/AuthContext';
import { startGuestBook } from '../reader/guest';
import { KIDS_STEPS, STORY_STEPS } from '../reader/tourSteps';
import { useTour } from '../reader/useTour';
import VoiceSelect from '../components/VoiceSelect';
import './StoryReader.css';

const THEMES = [
  { value: 'paper', label: 'Paper' },
  { value: 'sepia', label: 'Sepia' },
  { value: 'night', label: 'Night' },
];
const FONTS = [
  { value: 'serif', label: 'Serif' },
  { value: 'sans', label: 'Sans' },
];
const SIZES = [16, 17, 18, 19, 20, 22, 24, 26];
const BOOK_GAP = 48; // space between the pages of the book view

// Literata is a typeface made for long reading on screens; only the story reader loads it.
function loadReadingFont() {
  if (document.getElementById('tale-reading-font')) return;
  const link = document.createElement('link');
  link.id = 'tale-reading-font';
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,600;1,7..72,400&display=swap';
  document.head.appendChild(link);
}

/** Sentences of the story (title first) and the blocks that show them. */
function layoutStory(story) {
  const sentences = [];
  const add = (text) => ({ i: sentences.push(text) - 1, text });
  const title = add(story.title);
  const blocks = story.blocks.map((block) => {
    if (block.type === 'break') return { type: 'break' };
    if (block.type === 'verse') {
      return { type: 'verse', lines: block.text.split('\n').map((line) => splitSentences(line).map(add)) };
    }
    return { type: block.type, parts: splitSentences(block.text).map(add) };
  });
  return { sentences, title, blocks };
}

/**
 * The text selected in the story, with the sentences around it so the AI knows who "he" is,
 * and where to show the menu. Null when nothing in the story is selected.
 */
function readStorySelection(sentences) {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !selection.rangeCount) return null;
  const range = selection.getRangeAt(0);
  const spans = [...document.querySelectorAll('.tale__story [data-s], .kids [data-s]')]
    .filter((span) => !span.closest('.tale__stage') && range.intersectsNode(span));
  const text = selection.toString().replace(/\s+/g, ' ').trim();
  if (!spans.length || !text) return null;
  const first = Number(spans[0].dataset.s);
  const last = Number(spans[spans.length - 1].dataset.s);
  const before = sentences.slice(Math.max(0, first - 10), first).join(' ').slice(-1000);
  const box = range.getBoundingClientRect();
  return {
    text: text.slice(0, 2000),
    around: `${before} ${sentences.slice(first, last + 5).join(' ')}`.trim().slice(0, 2900),
    x: box.left + box.width / 2,
    y: box.top,
  };
}

const hasSelection = () => window.getSelection()?.isCollapsed === false;

function Sentence({ part, current, onPick }) {
  return (
    <span
      data-s={part.i}
      className={part.i === current ? 'is-speaking' : undefined}
      onClick={onPick ? () => onPick(part.i) : undefined}
    >
      {part.text}
    </span>
  );
}

function joinParts(parts, current, onPick) {
  return parts.map((part, index) => (
    <span key={part.i}>
      {index ? ' ' : ''}
      <Sentence part={part} current={current} onPick={onPick} />
    </span>
  ));
}

/** The story's text. Long ones have hundreds of sentences, so page turns must not redraw it. */
const StoryText = memo(function StoryText({ blocks, current, onPick }) {
  return (
    <div className="tale__text">
      {blocks.map((block, index) => {
        if (block.type === 'break') return <p key={index} className="tale__break" aria-hidden="true">✻ ✻ ✻</p>;
        if (block.type === 'h') return <h2 key={index} className="tale__subhead">{joinParts(block.parts, current, onPick)}</h2>;
        if (block.type === 'verse') {
          return (
            <p key={index} className="tale__verse">
              {block.lines.map((line, lineIndex) => (
                <span key={lineIndex} className="tale__verse-line">{joinParts(line, current, onPick)}</span>
              ))}
            </p>
          );
        }
        return <p key={index}>{joinParts(block.parts, current, onPick)}</p>;
      })}
    </div>
  );
});

/** Playful animated illustrations around the story (paper theme only). */
function StoryDoodles() {
  return (
    <div className="tale__doodles" aria-hidden="true">
      <svg className="tale__doodle tale__doodle--sun" viewBox="0 0 64 64" fill="none">
        <g className="tale__doodle-rays" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
          <path d="M32 5v7M32 52v7M5 32h7M52 32h7M12.6 12.6l5 5M46.4 46.4l5 5M51.4 12.6l-5 5M17.6 46.4l-5 5" />
        </g>
        <circle cx="32" cy="32" r="13" fill="currentColor" />
      </svg>

      <svg className="tale__doodle tale__doodle--cloud tale__doodle--cloud-a" viewBox="0 0 96 48" fill="currentColor">
        <path d="M22 40a12 12 0 0 1-1-23.9A16 16 0 0 1 52.6 12a13 13 0 0 1 20 9.6A10.5 10.5 0 0 1 70 40Z" />
      </svg>
      <svg className="tale__doodle tale__doodle--cloud tale__doodle--cloud-b" viewBox="0 0 96 48" fill="currentColor">
        <path d="M22 40a12 12 0 0 1-1-23.9A16 16 0 0 1 52.6 12a13 13 0 0 1 20 9.6A10.5 10.5 0 0 1 70 40Z" />
      </svg>

      <svg className="tale__doodle tale__doodle--star tale__doodle--star-a" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 1.5 14.9 9l7.6 3-7.6 3-2.9 7.5L9.1 15 1.5 12l7.6-3Z" />
      </svg>
      <svg className="tale__doodle tale__doodle--star tale__doodle--star-b" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 1.5 14.9 9l7.6 3-7.6 3-2.9 7.5L9.1 15 1.5 12l7.6-3Z" />
      </svg>

      <svg className="tale__doodle tale__doodle--balloon" viewBox="0 0 48 64" fill="none">
        <path d="M24 2c11 0 19 8 19 19 0 13-13 22-19 25-6-3-19-12-19-25C5 10 13 2 24 2Z" fill="currentColor" />
        <path d="M18 46h12l-2 9h-8z" fill="#b9813e" />
        <path d="M19 44l-2 13M29 44l2 13" stroke="#8a5a26" strokeWidth="1.5" />
      </svg>
    </div>
  );
}

/** A new story is a fresh reader (state, listening, scroll), so key it by the story. */
export default function StoryReaderRoute() {
  const { bookId, position } = useParams();
  useEffect(loadReadingFont, []);
  return <StoryReader key={`${bookId}/${position}`} bookId={bookId} position={Number(position)} />;
}

function StoryReader({ bookId, position }) {
  const navigate = useNavigate();
  const location = useLocation();
  const story = useApiData(() => getStory(bookId, position), [bookId, position]);
  const data = story.data;

  const [theme, setTheme] = useLocalStorage('bookwise.stories.theme', 'paper');
  const [font, setFont] = useLocalStorage('bookwise.stories.font', 'serif');
  const [size, setSize] = useLocalStorage('bookwise.stories.size', 19);
  // Kids mode: on for children's books until the reader chooses for themselves.
  const [kidsChoice, setKidsChoice] = useLocalStorage('bookwise.stories.kids', null);
  const kids = Boolean(data) && (kidsChoice ?? data.shelf === 'childrens');
  const guest = !useAuth().isAuthenticated;
  const tour = useTour(kids ? 'kids' : 'story', Boolean(data));
  const [card, setCard] = useState(0);
  const [panel, setPanel] = useState(null); // null | 'contents' | 'text' | 'background' | 'study'
  const [selected, setSelected] = useState(null); // text selected, choosing what to do with it
  const [study, setStudy] = useState(null); // what the AI panel works on: { id, job }
  const [join, setJoin] = useState(false);
  const [progress, setProgress] = useState(0);
  const [finished, setFinished] = useState(() => readStoryProgress(bookId).finished.includes(position));
  const endRef = useRef(null);

  const contents = useApiData(
    () => (panel === 'contents' ? getStoryCollection(bookId) : Promise.resolve(null)),
    [bookId, panel === 'contents'],
  );
  const readingBackground = useReadingBackground(panel === 'background');

  useEffect(() => {
    window.scrollTo(0, 0);
    saveStoryProgress(bookId, { last: position });
  }, [bookId, position]);

  useEffect(() => {
    if (data) startGuestBook(bookId, data.book_title);
  }, [bookId, data]);

  useEffect(() => {
    if (data) document.title = `${data.title} · ${data.book_title} · Bookoleaf Stories`;
  }, [data]);

  // Reading progress through the story, and "finished" once its end comes into view.
  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 1);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [data, size, font]);

  const markFinished = useCallback(() => {
    saveStoryProgress(bookId, { finished: position });
    trackStory({ bookId, position, minutes: data?.reading_minutes });
    setFinished(true);
  }, [bookId, position, data]);

  useEffect(() => {
    const end = endRef.current;
    if (!end || finished) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) markFinished();
    });
    observer.observe(end);
    return () => observer.disconnect();
  }, [markFinished, finished, kids]);

  // --- Book view ---------------------------------------------------------------------
  // Like a picture book: the story is laid out in fixed-height columns, each column is
  // a page, and the reader turns them (two at a time on wide screens).
  const [view, setView] = useLocalStorage('bookwise.stories.view', 'scroll'); // 'scroll' | 'book'
  const [spread, setSpread] = useState(() => (typeof window === 'undefined' ? false : window.matchMedia('(min-width: 900px)').matches));
  const [pageIndex, setPageIndex] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [pageSize, setPageSize] = useState({ width: 0, height: 0 });
  const bookRef = useRef(null);
  const flowRef = useRef(null);
  const shellRef = useRef(null);
  const stageRef = useRef(null); // the turning sheet is drawn here
  const endTurn = useRef(null);
  const touchStart = useRef(null);

  const turnStep = spread ? 2 : 1;
  const lastBookPage = Math.max(0, Math.floor((pageCount - 1) / turnStep) * turnStep);
  const atBookEnd = pageIndex >= lastBookPage;
  const bookProgress = Math.min(1, (pageIndex + turnStep) / Math.max(1, pageCount));

  useEffect(() => {
    if (view !== 'book') return undefined;
    const element = bookRef.current;
    if (!element) return undefined;
    const measure = () => {
      const wide = window.matchMedia('(min-width: 900px)').matches;
      const columns = wide ? 2 : 1;
      setSpread(wide);
      setPageSize({
        width: Math.floor((element.clientWidth - BOOK_GAP * (columns - 1)) / columns),
        height: element.clientHeight,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => observer.disconnect();
  }, [view, kids]);

  // Count the columns (= pages) once the text is laid out at the current size.
  useEffect(() => {
    const flow = flowRef.current;
    if (view !== 'book' || !flow || !pageSize.width) return;
    const total = Math.max(1, Math.round((flow.scrollWidth + BOOK_GAP) / (pageSize.width + BOOK_GAP)));
    setPageCount(total);
    setPageIndex((index) => Math.min(index, Math.max(0, Math.floor((total - 1) / turnStep) * turnStep)));
  }, [view, pageSize, data, size, font, turnStep]);

  const showBookPage = useCallback((next) => {
    if (next === pageIndex) return;
    endTurn.current?.();
    endTurn.current = null;
    if (stageRef.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      endTurn.current = turnSheet({
        stage: stageRef.current,
        book: bookRef.current,
        flow: flowRef.current,
        shell: shellRef.current,
        from: pageIndex,
        to: next,
        step: pageSize.width + BOOK_GAP,
        spread,
      });
    }
    setPageIndex(next);
  }, [pageIndex, pageSize.width, spread]);

  const turnPage = useCallback((direction) => {
    showBookPage(Math.min(Math.max(0, pageIndex + direction * turnStep), lastBookPage));
  }, [showBookPage, pageIndex, lastBookPage, turnStep]);

  // A new page size means the sheet no longer fits: drop it.
  useEffect(() => () => {
    endTurn.current?.();
    endTurn.current = null;
  }, [pageSize, view, kids]);

  function handleBookTouchEnd(event) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || listenOpen || hasSelection()) return;
    const x = event.changedTouches[0].clientX - start.x;
    const y = event.changedTouches[0].clientY - start.y;
    if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y) * 1.5) turnPage(x < 0 ? 1 : -1);
  }

  const goToStory = useCallback((number, state) => navigate(`/stories/${bookId}/${number}`, { state }), [bookId, navigate]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.target.closest?.('input, textarea, select') || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'Escape') setPanel(null);
      if (kids) return; // Kids mode turns its own cards
      if (view === 'book') {
        if (event.key === 'ArrowRight') {
          if (!atBookEnd) turnPage(1);
          else if (data?.next) goToStory(data.next.position);
        }
        if (event.key === 'ArrowLeft') {
          if (pageIndex > 0) turnPage(-1);
          else if (data?.previous) goToStory(data.previous.position);
        }
        return;
      }
      if (event.key === 'ArrowRight' && data?.next) goToStory(data.next.position);
      if (event.key === 'ArrowLeft' && data?.previous) goToStory(data.previous.position);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [data, goToStory, view, atBookEnd, pageIndex, turnPage, kids]);

  const layout = useMemo(() => (data ? layoutStory(data) : null), [data]);

  // --- AI help with selected text ------------------------------------------------------
  const sentences = layout?.sentences;
  useEffect(() => {
    if (!sentences) return undefined;
    let timer = null;
    const onSelect = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const next = readStorySelection(sentences);
        if (next || !hasSelection()) setSelected(next);
      }, 200);
    };
    document.addEventListener('selectionchange', onSelect);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('selectionchange', onSelect);
    };
  }, [sentences]);
  const closeSelection = useCallback(() => setSelected(null), []);

  function studySelection(task) {
    const { text, around } = selected;
    setSelected(null);
    window.getSelection()?.removeAllRanges();
    if (guest) {
      setJoin(true);
      return;
    }
    if (listening) listen.pause();
    setStudy((open) => ({ id: (open?.id ?? 0) + 1, job: { task, text, around } }));
    setPanel('study');
  }

  // --- Listen mode -------------------------------------------------------------------
  // Coming from the previous story while listening: carry straight on.
  const autoStart = Boolean(location.state?.listen) && speechSupported();
  const [listenOpen, setListenOpen] = useState(autoStart);
  const [listenRate, setListenRate] = useLocalStorage('bookwise.reader.listenRate', 1);
  const [voiceURI, setVoiceURI] = useLocalStorage('bookwise.reader.voice', '');
  const [keepListening, setKeepListening] = useLocalStorage('bookwise.stories.keepListening', true);
  const voices = useVoices(listenOpen);
  const loadSentences = useCallback(
    () => Promise.resolve(layout.sentences.map((text) => ({ text, items: [0, 0] }))),
    [layout],
  );
  const listen = useListen({
    pageCount: 1,
    loadSentences: layout ? loadSentences : null,
    visiblePages: [1],
    showPage: () => {},
    rate: listenRate,
    voiceURI,
  });
  const listening = listen.status === 'playing' || listen.status === 'loading';
  const current = listen.position?.sentence ?? -1;
  const { restartSentence, play: listenPlay, stop: listenStop, startAt: listenFrom } = listen;

  const cards = useMemo(() => (layout ? kidsCards(layout) : []), [layout]);
  const turnCard = useCallback((direction) => {
    const next = Math.min(Math.max(0, card + direction), cards.length - 1);
    if (next === card) return;
    setCard(next);
    if (next === cards.length - 1) {
      listenStop();
      markFinished();
    } else if (listening) {
      listenFrom(1, cards[next].first);
    }
  }, [card, cards, listening, listenStop, listenFrom, markFinished]);

  useEffect(() => {
    if (!kids) return undefined;
    const onKey = (event) => {
      if (event.target.closest?.('input, textarea, select') || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowRight') turnCard(1);
      if (event.key === 'ArrowLeft') turnCard(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [kids, turnCard]);

  const autoStarted = useRef(false);
  useEffect(() => {
    if (!autoStart || !layout || autoStarted.current) return;
    autoStarted.current = true;
    listenPlay(1);
  }, [autoStart, layout, listenPlay]);

  const voiceSettings = `${listenRate}|${voiceURI}`;
  const appliedVoiceSettings = useRef(voiceSettings);
  useEffect(() => {
    if (appliedVoiceSettings.current === voiceSettings) return;
    appliedVoiceSettings.current = voiceSettings;
    restartSentence();
  }, [voiceSettings, restartSentence]);

  // Keep the sentence being read on screen (or on page, in the book view).
  useEffect(() => {
    if (current < 0) return;
    if (kids) {
      const frame = requestAnimationFrame(() => setCard(cardOf(cards, current)));
      return () => cancelAnimationFrame(frame);
    }
    const element = document.querySelector(`.tale__story [data-s="${current}"]`);
    if (!element) return;
    if (view === 'book') {
      const step = pageSize.width + BOOK_GAP;
      if (!pageSize.width) return;
      // The page is measured after layout, so turn it on the next frame.
      const page = Math.floor((element.offsetLeft + 1) / step);
      const frame = requestAnimationFrame(() => {
        showBookPage(Math.max(0, Math.floor(page / turnStep) * turnStep));
      });
      return () => cancelAnimationFrame(frame);
    }
    const rect = element.getBoundingClientRect();
    if (rect.top < 90 || rect.bottom > window.innerHeight - 120) element.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [current, view, pageSize.width, turnStep, kids, cards, showBookPage]);

  // At the end of the story, go on to the next one (if the reader wants that).
  const lastSentence = layout ? layout.sentences.length - 1 : -1;
  const reachedEnd = useRef(false);
  useEffect(() => {
    if (current === lastSentence && lastSentence >= 0) reachedEnd.current = true;
  }, [current, lastSentence]);
  useEffect(() => {
    if (listen.status !== 'idle' || !reachedEnd.current) return;
    reachedEnd.current = false;
    if (kids) {
      // Stop for the star instead of running on to the next story.
      const frame = requestAnimationFrame(() => {
        markFinished();
        setCard(cards.length - 1);
      });
      return () => cancelAnimationFrame(frame);
    }
    saveStoryProgress(bookId, { finished: position });
    trackStory({ bookId, position, minutes: data?.reading_minutes });
    if (keepListening && data?.next) goToStory(data.next.position, { listen: true });
  }, [listen.status, keepListening, data, bookId, position, goToStory, kids, cards, markFinished]);

  function toggleListen() {
    if (listenOpen) {
      listen.stop();
      setListenOpen(false);
    } else {
      setListenOpen(true);
      listen.play(1);
    }
  }

  /** Kids mode's one big button: read this card aloud, pause, or carry on. */
  function toggleReadToMe() {
    setListenOpen(true);
    if (listening) listen.pause();
    else if (listen.status === 'paused' && cardOf(cards, current) === card) listen.play(1);
    else listenFrom(1, cards[card].first);
  }

  function toggleKids() {
    listen.stop();
    setListenOpen(false);
    setPanel(null);
    setCard(0);
    setKidsChoice(!kids);
  }

  const pickSentence = useCallback((index) => { if (!hasSelection()) listenFrom(1, index); }, [listenFrom]);
  const pick = listenOpen ? pickSentence : null;

  // --- Render ---------------------------------------------------------------------------
  const themeClass = kids ? 'tale tale--kids' : `tale tale--${theme} tale--${font}${listenOpen ? ' tale--listening' : ''}${readingBackground.applied ? ' has-background' : ''}`;
  const style = { '--tale-size': `${size}px` };

  const storyContent = !data ? (
    <div className="tale__loading" role="status">
      <span className="tale__skeleton tale__skeleton--title" />
      <span className="tale__skeleton" />
      <span className="tale__skeleton" />
      <span className="tale__skeleton tale__skeleton--short" />
    </div>
  ) : (
    <article className="tale__story" lang="en">
      <header className="tale__head">
        <p className="tale__kicker">{data.book_title}</p>
        <h1 className="tale__title"><Sentence part={layout.title} current={current} onPick={pick} /></h1>
        <p className="tale__meta">
          <span>{data.reading_minutes} min read</span>
          {finished ? <span className="tale__read"><Check size={14} aria-hidden="true" /> Read</span> : null}
        </p>
        <div className="tale__ornament" aria-hidden="true"><span>❦</span></div>
      </header>

      <StoryText blocks={layout.blocks} current={current} onPick={pick} />

      <div className="tale__end" ref={endRef}>
        <span aria-hidden="true">✦</span> The End <span aria-hidden="true">✦</span>
      </div>

      <nav className="tale__next" aria-label="More stories">
        {data.previous ? (
          <Link to={`/stories/${bookId}/${data.previous.position}`} className="tale__nav tale__nav--previous">
            <span className="tale__nav-label"><ChevronLeft size={15} aria-hidden="true" /> Previous story</span>
            <span className="tale__nav-title">{data.previous.title}</span>
          </Link>
        ) : <span />}
        {data.next ? (
          <Link to={`/stories/${bookId}/${data.next.position}`} className="tale__nav tale__nav--next">
            <span className="tale__nav-label">Next story <ChevronRight size={15} aria-hidden="true" /></span>
            <span className="tale__nav-title">{data.next.title}</span>
          </Link>
        ) : (
          <Link to={`/stories/${bookId}`} className="tale__nav tale__nav--next">
            <span className="tale__nav-label">You finished the book <BookOpen size={15} aria-hidden="true" /></span>
            <span className="tale__nav-title">Back to {data.book_title}</span>
          </Link>
        )}
      </nav>
      {guest ? (
        <aside className="tale__join">
          <h2>Enjoying the stories?</h2>
          <p>Create a free account to open every book in the library.</p>
          <JoinLinks />
        </aside>
      ) : null}
      {data.pdf_page ? (
        <p className="tale__pdf-link">
          <Link to={`/read/${bookId}?page=${data.pdf_page}`}>Read this story in the book view <ArrowRight size={14} aria-hidden="true" /></Link>
        </p>
      ) : null}
      <p className="tale__pdf-link">
        <Link to={`/ai-reader?book=${bookId}`}>Ask the AI about this collection <ArrowRight size={14} aria-hidden="true" /></Link>
      </p>
    </article>
  );

  if (story.error && !data) {
    if (guest && /sign in/i.test(story.error)) return <FreeBookNeedsAccount />;
    return (
      <div className={themeClass} style={style}>
        <div className="tale__missing">
          <p role="alert">This story could not be opened: {story.error}</p>
          <Link to={`/stories/${bookId}`} className="btn btn--secondary">Back to the collection</Link>
        </div>
      </div>
    );
  }

  return (
    <div className={themeClass} style={style}>
      {readingBackground.applied && !kids ? (
        <div
          className="tale__backdrop"
          aria-hidden="true"
          style={{ backgroundImage: `url("${backgroundSrc(readingBackground.applied)}")` }}
        />
      ) : null}
      {theme === 'paper' && !readingBackground.applied && !kids ? <StoryDoodles /> : null}
      {kids ? null : <div className="tale__progress" aria-hidden="true"><span style={{ transform: `scaleX(${view === 'book' ? bookProgress : progress})` }} /></div>}

      <header className="tale__bar">
        <Link to={`/stories/${bookId}`} className="tale__back" aria-label="Back to the collection">
          <ArrowLeft size={18} aria-hidden="true" />
          <span>{data?.book_title ?? 'Stories'}</span>
        </Link>
        {data ? <span className="tale__count">Story {data.position} of {data.story_count}</span> : null}
        <div className={`tale__tools${kids ? ' tale__tools--kids' : ''}`}>
          {data ? (
            <button type="button" className="tale__kids" data-tour="kids" onClick={toggleKids} aria-pressed={kids}>
              {kids ? 'Exit Kids mode' : <><Blocks size={16} aria-hidden="true" /> Kids mode</>}
            </button>
          ) : null}
          <button
            type="button"
            className={`tale__tool tale__tool--reading${view === 'book' ? ' is-active' : ''}`}
            data-tour="view"
            onClick={() => setView(view === 'book' ? 'scroll' : 'book')}
            aria-pressed={view === 'book'}
            aria-label={view === 'book' ? 'Switch to scrolling view' : 'Switch to book view'}
            title={view === 'book' ? 'Scrolling view' : 'Book view (pages)'}
          >
            <BookOpen size={18} />
          </button>
          <button
            type="button"
            className={`tale__tool${panel === 'contents' ? ' is-active' : ''}`}
            data-tour="contents"
            onClick={() => setPanel(panel === 'contents' ? null : 'contents')}
            aria-expanded={panel === 'contents'}
            aria-label="All stories in this book"
            title="Stories in this book"
          >
            <List size={18} />
          </button>
          {speechSupported() ? (
            <button
              type="button"
              className={`tale__tool tale__tool--reading${listenOpen ? ' is-active' : ''}`}
              data-tour="listen"
              onClick={toggleListen}
              aria-pressed={listenOpen}
              aria-label={listenOpen ? 'Stop listening' : 'Listen to this story'}
              title={listenOpen ? 'Stop listening' : 'Listen (read aloud)'}
              disabled={!layout}
            >
              <Headphones size={18} />
            </button>
          ) : null}
          <button
            type="button"
            className={`tale__tool tale__tool--reading${panel === 'background' ? ' is-active' : ''}`}
            data-tour="background"
            onClick={() => setPanel(panel === 'background' ? null : 'background')}
            aria-expanded={panel === 'background'}
            aria-label="Reading background"
            title="Reading background"
          >
            <ImageIcon size={18} />
          </button>
          <button
            type="button"
            className={`tale__tool tale__tool--reading${panel === 'text' ? ' is-active' : ''}`}
            data-tour="text"
            onClick={() => setPanel(panel === 'text' ? null : 'text')}
            aria-expanded={panel === 'text'}
            aria-label="Text settings"
            title="Text size, font and colour"
          >
            <Type size={18} />
          </button>
          <button type="button" className="tale__tool" onClick={tour.start} data-tour="guide" aria-label="Show me around" title="Show me around">
            <CircleHelp size={18} />
          </button>
        </div>
      </header>

      {panel === 'text' ? (
        <div className="tale__panel tale__panel--text" role="dialog" aria-label="Text settings">
          <div className="tale__setting">
            <span>Size</span>
            <div className="tale__stepper">
              <button type="button" onClick={() => setSize(SIZES[Math.max(0, SIZES.indexOf(size) - 1)] ?? 19)} disabled={size <= SIZES[0]} aria-label="Smaller text"><Minus size={16} /></button>
              <output aria-live="polite">{size}</output>
              <button type="button" onClick={() => setSize(SIZES[Math.min(SIZES.length - 1, SIZES.indexOf(size) + 1)] ?? 19)} disabled={size >= SIZES[SIZES.length - 1]} aria-label="Larger text"><Plus size={16} /></button>
            </div>
          </div>
          <div className="tale__setting">
            <span>Font</span>
            <div className="tale__choices">
              {FONTS.map((item) => (
                <button key={item.value} type="button" className={`tale__choice tale__choice--${item.value}${font === item.value ? ' is-active' : ''}`} onClick={() => setFont(item.value)} aria-pressed={font === item.value}>
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div className="tale__setting">
            <span>Colour</span>
            <div className="tale__choices">
              {THEMES.map((item) => (
                <button key={item.value} type="button" className={`tale__swatch tale__swatch--${item.value}${theme === item.value ? ' is-active' : ''}`} onClick={() => setTheme(item.value)} aria-pressed={theme === item.value}>
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {panel === 'background' ? (
        <div className="tale__panel tale__panel--backgrounds" role="dialog" aria-label="Reading background">
          <div className="tale__panel-head">
            <strong>Reading background</strong>
            <button type="button" className="tale__tool" onClick={() => setPanel(null)} aria-label="Close">
              <X size={17} />
            </button>
          </div>
          <ReadingBackgroundPicker
            backgrounds={readingBackground.backgrounds}
            selectedId={readingBackground.selected?.id ?? null}
            onSelect={readingBackground.select}
            onPreview={readingBackground.setPreview}
            loading={readingBackground.loadingList}
            error={readingBackground.error}
            note={readingBackground.note}
            saving={readingBackground.saving}
          />
        </div>
      ) : null}

      {panel === 'contents' ? (
        <>
          <button type="button" className="tale__scrim" aria-label="Close the list of stories" onClick={() => setPanel(null)} />
          <nav className="tale__panel tale__panel--contents" aria-label="Stories in this book">
            <div className="tale__panel-head">
              <strong>{data?.book_title}</strong>
              <button type="button" className="tale__tool" onClick={() => setPanel(null)} aria-label="Close"><X size={17} /></button>
            </div>
            {contents.data ? (
              <ol>
                {contents.data.stories.map((item) => {
                  const done = readStoryProgress(bookId).finished.includes(item.position);
                  return (
                    <li key={item.position}>
                      <Link
                        to={`/stories/${bookId}/${item.position}`}
                        className={`tale__toc-item${item.position === position ? ' is-current' : ''}`}
                        aria-current={item.position === position ? 'page' : undefined}
                        onClick={() => setPanel(null)}
                      >
                        <span className="tale__toc-number">{done ? <Check size={13} aria-label="read" /> : item.position}</span>
                        <span className="tale__toc-title">{item.title}</span>
                        <span className="tale__toc-time">{item.reading_minutes} min</span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            ) : <p className="tale__panel-note">Loading…</p>}
          </nav>
        </>
      ) : null}

      {kids && cards.length ? (
        <KidsStory
          story={data}
          cards={cards}
          index={Math.min(card, cards.length - 1)}
          onTurn={turnCard}
          current={current}
          stars={Math.max(1, readStoryProgress(bookId).finished.length)}
          bookId={bookId}
          guest={guest}
          listen={{
            supported: speechSupported(),
            open: listenOpen,
            playing: listening,
            toggle: toggleReadToMe,
            pick,
            rate: listenRate,
            setRate: setListenRate,
            voices,
            voiceURI,
            setVoice: setVoiceURI,
          }}
        />
      ) : view === 'book' ? (
        <main className="tale__book-wrap">
          <div
            className={`tale__book-shell${spread ? ' is-spread' : ''}`}
            ref={shellRef}
            onTouchStart={(event) => { touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }}
            onTouchEnd={handleBookTouchEnd}
          >
            <div className="tale__book" ref={bookRef}>
              <div
                className="tale__book-flow"
                ref={flowRef}
                style={{
                  columnWidth: pageSize.width ? `${pageSize.width}px` : undefined,
                  columnGap: `${BOOK_GAP}px`,
                  height: pageSize.height ? `${pageSize.height}px` : '100%',
                  transform: `translateX(${-pageIndex * (pageSize.width + BOOK_GAP)}px)`,
                }}
              >
                {storyContent}
              </div>
            </div>
            <div className="tale__stage" ref={stageRef} aria-hidden="true" inert />
          </div>
          <div className="tale__book-foot" aria-live="polite">
            {spread && pageIndex + 1 < pageCount
              ? `Pages ${pageIndex + 1}–${Math.min(pageIndex + 2, pageCount)} of ${pageCount}`
              : `Page ${pageIndex + 1} of ${pageCount}`}
          </div>
          <div className="tale__book-nav">
            <button
              type="button"
              className="tale__book-turn"
              onClick={() => turnPage(-1)}
              disabled={listenOpen || pageIndex === 0}
              title={listenOpen ? 'Listening — use the listen controls' : undefined}
            >
              <ChevronLeft size={17} aria-hidden="true" /> Previous
            </button>
            <button
              type="button"
              className="tale__book-turn tale__book-turn--next"
              onClick={() => (atBookEnd ? data?.next && goToStory(data.next.position) : turnPage(1))}
              disabled={listenOpen || (!atBookEnd && pageCount <= turnStep)}
              title={listenOpen ? 'Listening — use the listen controls' : undefined}
            >
              {atBookEnd ? (data?.next ? 'Next story' : 'The End') : 'Next page'} <ChevronRight size={17} aria-hidden="true" />
            </button>
          </div>
        </main>
      ) : (
        <main className="tale__page">{storyContent}</main>
      )}

      {listenOpen && !kids ? (
        <div className="tale__listen" role="region" aria-label="Listen mode">
          <button type="button" className="tale__listen-play" onClick={() => (listening ? listen.pause() : listen.play(1))} aria-label={listening ? 'Pause' : 'Play'}>
            {listening ? <Pause size={18} /> : <Play size={18} />}
          </button>
          <button type="button" className="tale__tool" onClick={toggleListen} aria-label="Stop and close listen mode" title="Stop">
            <Square size={14} />
          </button>
          <span className="tale__listen-status" aria-live="polite">
            {listen.status === 'loading' ? 'Preparing…' : null}
            {listen.status === 'playing' ? 'Reading aloud · tap a sentence to jump' : null}
            {listen.status === 'paused' ? 'Paused' : null}
            {listen.status === 'idle' ? 'Finished' : null}
          </span>
          <label className="tale__listen-field">
            <span>Speed</span>
            <select value={listenRate} onChange={(event) => setListenRate(Number(event.target.value))}>
              {LISTEN_RATES.map((value) => <option key={value} value={value}>{value}×</option>)}
            </select>
          </label>
          <label className="tale__listen-field tale__listen-voice">
            <span>Voice</span>
            <VoiceSelect voices={voices} value={voiceURI} onChange={setVoiceURI} />
          </label>
          <label className="tale__listen-check">
            <input type="checkbox" checked={keepListening} onChange={(event) => setKeepListening(event.target.checked)} />
            <span>Go on to the next story</span>
          </label>
        </div>
      ) : null}

      {panel === 'study' && study ? (
        <div className="tale__study">
          <StudyPanel key={study.id} bookId={bookId} job={study.job} onClose={() => setPanel(null)} />
        </div>
      ) : null}
      {selected ? (
        <Popover x={selected.x} y={selected.y} onClose={closeSelection} label="Get help with the selected text">
          <StudyActions onPick={studySelection} />
        </Popover>
      ) : null}
      {join ? <JoinPrompt reason="study" onClose={() => setJoin(false)} /> : null}

      {tour.open ? (
        <ReaderTour key={kids ? 'kids' : 'story'} steps={kids ? KIDS_STEPS : STORY_STEPS} guest={guest} background={readingBackground} onClose={tour.close} />
      ) : null}
    </div>
  );
}
