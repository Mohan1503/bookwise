import { useEffect, useRef, useState } from 'react';
import { Ban } from 'lucide-react';
import { SCENERY, backgroundSrc } from '../reader/scenery';
import { useDialogKeys } from '../reader/useDialogKeys';
import './ReaderGuide.css';

const SCENES = ['mirror-lake', 'forest-waterfall', 'lavender-field', 'ocean-sunset', 'milky-way']
  .map((id) => SCENERY.find((scene) => scene.id === id)).filter(Boolean);
const GAP = 14;

const find = (target) => {
  const element = document.querySelector(`[data-tour="${target}"]`);
  return element?.getClientRects().length ? element : null;
};

/** Points at the reader's buttons one at a time. The background step works right there. */
export default function ReaderTour({ steps: allSteps, guest, background, onClose }) {
  const [steps] = useState(() => allSteps.filter((step) => !step.target || find(step.target)));
  const [index, setIndex] = useState(0);
  const [place, setPlace] = useState(null);
  const cardRef = useRef(null);
  const step = steps[index];
  const last = index === steps.length - 1;

  const next = () => (last ? onClose() : setIndex(index + 1));
  const back = () => setIndex(Math.max(0, index - 1));

  useDialogKeys(cardRef, (key) => {
    if (key === 'Escape') onClose();
    if (key === 'ArrowRight') next();
    if (key === 'ArrowLeft') back();
  });

  useEffect(() => {
    const measure = () => {
      const target = step.target && find(step.target);
      const card = cardRef.current;
      if (!target || !card) {
        setPlace(null);
        return;
      }
      const box = target.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = card;
      const below = box.bottom + GAP + height < window.innerHeight;
      setPlace({
        hole: { left: box.left - 5, top: box.top - 5, width: box.width + 10, height: box.height + 10 },
        card: {
          left: Math.max(12, Math.min(box.left + box.width / 2 - width / 2, window.innerWidth - width - 12)),
          top: below ? box.bottom + GAP : Math.max(12, box.top - GAP - height),
        },
      });
    };
    measure();
    window.addEventListener('resize', measure);
    cardRef.current?.querySelector('.guide__btn--main')?.focus();
    return () => window.removeEventListener('resize', measure);
  }, [step]);

  return (
    <div className={`guide${place ? ' has-target' : ''}${step.scenes ? ' guide--scenes' : ''}`}>
      <div className="guide__shade" />
      {place ? <div className="guide__hole" style={place.hole} aria-hidden="true" /> : null}
      <div className="guide__card" ref={cardRef} style={place?.card} role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text">
        <h2 id="tour-title">{step.title}</h2>
        <p id="tour-text">{step.text}{step.account && guest ? ' You need a free account for this one.' : ''}</p>
        {step.scenes ? (
          <div className="guide__scenes" role="group" aria-label="Reading background">
            {SCENES.map((scene) => (
              <button
                key={scene.id}
                type="button"
                onClick={() => background.select(scene)}
                aria-pressed={background.selected?.id === scene.id}
                aria-label={scene.name}
                title={scene.name}
              >
                <img src={backgroundSrc(scene, { small: true })} alt="" />
              </button>
            ))}
            <button type="button" onClick={() => background.select(null)} aria-pressed={!background.selected} aria-label="No background" title="No background">
              <Ban size={18} aria-hidden="true" />
            </button>
          </div>
        ) : null}
        <div className="guide__foot">
          {last ? <span /> : <button type="button" className="guide__skip" onClick={onClose}>Skip</button>}
          <span className="guide__count">{index + 1} of {steps.length}</span>
          {index ? <button type="button" className="guide__btn" onClick={back}>Back</button> : null}
          <button type="button" className="guide__btn guide__btn--main" onClick={next}>
            {last ? 'Start reading' : index === 0 && !step.target ? 'Show me' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}
