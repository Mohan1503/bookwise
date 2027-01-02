import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Pause, Star, Volume2 } from 'lucide-react';
import KidsScene, { KidsCoverScene } from './KidsScene';
import VoiceSelect from './VoiceSelect';
import './KidsStory.css';

const SLOW = 0.75;

/** Baloo 2 for titles; Andika was drawn for people learning to read. Kids mode loads both. */
function loadKidsFonts() {
  if (document.getElementById('kids-fonts')) return;
  const link = document.createElement('link');
  link.id = 'kids-fonts';
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Andika:wght@400;700&family=Baloo+2:wght@600;700;800&display=swap';
  document.head.appendChild(link);
}

function Words({ parts, current, onPick }) {
  return parts.map((part, index) => (
    <span key={part.i}>
      {index ? ' ' : ''}
      <span data-s={part.i} className={part.i === current ? 'is-speaking' : undefined} onClick={onPick ? () => onPick(part.i) : undefined}>
        {part.text}
      </span>
    </span>
  ));
}

/** A story as a picture book for children: one card at a time (see reader/kidsStory.js). */
export default function KidsStory({ story, cards, index, onTurn, current, listen, stars, bookId, guest }) {
  const card = cards[index];
  const touchX = useRef(null);
  const last = cards.length - 1;
  const travelled = last ? index / last : 0;

  useEffect(loadKidsFonts, []);

  // On small screens the card can be taller than the screen: keep the spoken sentence in view.
  useEffect(() => {
    if (current >= 0) document.querySelector(`.kids [data-s="${current}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [current, index]);

  function say(name) {
    if (listen.playing || !listen.supported) return;
    window.speechSynthesis.cancel();
    const word = new SpeechSynthesisUtterance(name);
    word.rate = 0.8;
    const voice = listen.voices.find((item) => item.voiceURI === listen.voiceURI);
    if (voice) word.voice = voice;
    window.speechSynthesis.speak(word);
  }

  function handleTouchEnd(event) {
    if (touchX.current == null) return;
    const moved = event.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (window.getSelection()?.isCollapsed === false) return; // choosing words, not turning
    if (Math.abs(moved) > 60) onTurn(moved < 0 ? 1 : -1);
  }

  return (
    <main className="kids">
      <section
        className={`kids__book kids__book--${card.type}`}
        key={index}
        aria-live={listen.playing ? 'off' : 'polite'}
        onTouchStart={(event) => { touchX.current = event.touches[0].clientX; }}
        onTouchEnd={handleTouchEnd}
      >
        {card.type === 'title' ? (
          <>
            <KidsCoverScene slug={story.book_slug} />
            <div className="kids__words">
              <h1 className="kids__title"><span data-s={0} className={current === 0 ? 'is-speaking' : undefined}>{story.title}</span></h1>
              <p className="kids__from">A story from {story.book_title}</p>
            </div>
          </>
        ) : null}

        {card.type === 'story' ? (
          <>
            <KidsScene scene={card.scene} onSay={say} />
            <div className={`kids__words${card.words > 58 ? ' kids__words--long' : ''}`}>
              {card.groups.map((group) => {
                if (group.type === 'verse') {
                  return (
                    <p key={group.lines.flat()[0].i} className="kids__verse">
                      {group.lines.filter((line) => line.length).map((line) => (
                        <span key={line[0].i}><Words parts={line} current={current} onPick={listen.pick} /></span>
                      ))}
                    </p>
                  );
                }
                const Tag = group.type === 'h' ? 'h2' : 'p';
                return <Tag key={group.parts[0].i}><Words parts={group.parts} current={current} onPick={listen.pick} /></Tag>;
              })}
            </div>
          </>
        ) : null}

        {card.type === 'end' ? (
          <div className="kids__finish">
            <div className="kids__prize" aria-hidden="true">
              <Star size={120} />
              {[0, 1, 2, 3, 4, 5, 6, 7].map((ray) => <i key={ray} style={{ '--turn': `${ray * 45}deg` }} />)}
            </div>
            <h1 className="kids__title">You read the whole story!</h1>
            <p className="kids__from">{stars === 1 ? 'You have your first star in this book.' : `You have ${stars} stars in this book.`}</p>
            <div className="kids__choices">
              <button type="button" className="kids__button" onClick={() => onTurn(-last)}>Read it again</button>
              {story.next ? (
                <Link className="kids__button kids__button--go" to={`/stories/${bookId}/${story.next.position}`}>
                  <span>Next: {story.next.title}</span> <ArrowRight size={24} aria-hidden="true" />
                </Link>
              ) : (
                <Link className="kids__button kids__button--go" to="/stories">Choose another book</Link>
              )}
            </div>
            {guest ? (
              <p className="kids__grownups">Grown-ups: <Link to={`/signup?returnTo=${encodeURIComponent(`/stories/${bookId}`)}`}>create a free account</Link> to open every book.</p>
            ) : null}
          </div>
        ) : null}
      </section>

      <div className="kids__path" role="img" aria-label={`Page ${index + 1} of ${cards.length}`} style={{ '--at': travelled }}>
        <span aria-hidden="true">{index === last ? '🦋' : '🐛'}</span>
      </div>

      <div className="kids__controls">
        <button type="button" className="kids__button kids__button--turn" onClick={() => onTurn(-1)} disabled={index === 0} aria-label="Page before">
          <ArrowLeft size={28} aria-hidden="true" /> <span>Back</span>
        </button>
        {listen.supported && card.type !== 'end' ? (
          <div className="kids__listen" data-tour="kids-read">
            <button type="button" className="kids__button kids__button--listen" onClick={listen.toggle}>
              {listen.playing ? <Pause size={26} aria-hidden="true" /> : <Volume2 size={26} aria-hidden="true" />}
              {listen.playing ? 'Pause' : 'Read to me'}
            </button>
            <button type="button" className="kids__speed" onClick={() => listen.setRate(listen.rate === SLOW ? 1 : SLOW)} aria-label={listen.rate === SLOW ? 'Reading slowly. Read faster' : 'Reading at normal speed. Read slowly'} title={listen.rate === SLOW ? 'Slow' : 'Normal speed'}>
              <span aria-hidden="true">{listen.rate === SLOW ? '🐢' : '🐇'}</span>
            </button>
          </div>
        ) : <span />}
        <button type="button" className="kids__button kids__button--turn kids__button--go" onClick={() => onTurn(1)} disabled={index === last} aria-label="Next page" data-tour="kids-next">
          <span>{index === 0 ? 'Start' : 'Next'}</span> <ArrowRight size={28} aria-hidden="true" />
        </button>
      </div>

      {listen.supported && listen.open && listen.voices.length && card.type !== 'end' ? (
        <label className="kids__voice">Who reads? <VoiceSelect voices={listen.voices} value={listen.voiceURI} onChange={listen.setVoice} /></label>
      ) : null}
    </main>
  );
}
