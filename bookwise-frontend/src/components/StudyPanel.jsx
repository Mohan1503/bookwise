import { useEffect, useRef, useState } from 'react';
import { GraduationCap, Languages, Lightbulb, ScrollText, Square, X } from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { studyBook } from '../services/aiReaderService';
import LoadingSpinner from './LoadingSpinner';
import QuizCard from './QuizCard';
import './StudyPanel.css';

const HEADINGS = { explain: 'Explanation', translate: 'Telugu translation', summary: 'Summary', quiz: 'Quiz' };

/**
 * The reader's AI study panel: explains or translates the text just selected, and
 * summarises or makes a quiz from the chapter (or the last few pages) being read.
 *
 * `job` ({ task, text }) starts straight away; give the panel a new `key` for each job.
 */
export default function StudyPanel({ bookId, part, job = null, onClose }) {
  const [language, setLanguage] = useLocalStorage('bookwise.ai.language', 'en');
  const [result, setResult] = useState(job ? { task: job.task, label: '', text: '', status: 'streaming' } : null);
  const abortRef = useRef(null);
  const streaming = result?.status === 'streaming';

  async function run(task, answerLanguage = language) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const selected = task === 'explain' || task === 'translate';
    const update = (change) => {
      if (abortRef.current === controller) setResult((current) => ({ ...current, ...change(current) }));
    };
    setResult({ task, label: selected ? '' : part.label, text: '', status: 'streaming' });
    try {
      await studyBook({
        bookId,
        task,
        language: task === 'translate' ? 'te' : answerLanguage,
        ...(selected ? { text: job.text } : { pageFrom: part.from, pageTo: part.to }),
        signal: controller.signal,
        onEvent: (event) => {
          if (event.type === 'text') update((current) => ({ text: current.text + event.text }));
          if (event.type === 'error') update(() => ({ status: 'error', error: event.message }));
          if (event.type === 'done' && event.stop_reason === 'max_tokens') update(() => ({ cut: true }));
        },
      });
      update((current) => ({ status: current.status === 'streaming' ? 'done' : current.status }));
    } catch (error) {
      update(() => (error.name === 'AbortError' ? { status: 'stopped' } : { status: 'error', error: error.message }));
    }
  }

  const runRef = useRef(run);
  const firstTask = job?.task;
  useEffect(() => {
    // Waiting a tick means a panel that closes at once never sends its request.
    const timer = firstTask ? window.setTimeout(() => runRef.current(firstTask), 0) : 0;
    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [firstTask]);

  return (
    <aside className="reader__contents study" aria-label="AI study help">
      <div className="reader__contents-head">
        <strong>AI study help</strong>
        <button type="button" className="reader__icon-btn reader__icon-btn--small" onClick={onClose} aria-label="Close AI study help">
          <X size={15} />
        </button>
      </div>

      <div className="study__body">
        <div className="study__language" role="group" aria-label="Answer language">
          {[['en', 'English'], ['te', 'తెలుగు']].map(([value, label]) => (
            <button key={value} type="button" lang={value} aria-pressed={language === value} onClick={() => setLanguage(value)}>
              {label}
            </button>
          ))}
        </div>

        {job ? (
          <>
            <blockquote className="study__quote">{job.text}</blockquote>
            <div className="study__actions">
              <button type="button" onClick={() => run('explain')} disabled={streaming}>
                <Lightbulb size={16} aria-hidden="true" /> Explain
              </button>
              <button type="button" onClick={() => run('translate')} disabled={streaming}>
                <Languages size={16} aria-hidden="true" /> To Telugu
              </button>
            </div>
          </>
        ) : null}

        <p className="study__part">{part.label}</p>
        <div className="study__actions">
          <button type="button" onClick={() => run('summary')} disabled={streaming}>
            <ScrollText size={16} aria-hidden="true" /> Summarise
          </button>
          <button type="button" onClick={() => run('quiz')} disabled={streaming}>
            <GraduationCap size={16} aria-hidden="true" /> Quiz me
          </button>
        </div>

        {result ? (
          <section className="study__result" aria-label={HEADINGS[result.task]}>
            <div className="study__result-head">
              <h3>{HEADINGS[result.task]}</h3>
              {streaming ? (
                <button type="button" onClick={() => abortRef.current?.abort()}><Square size={11} aria-hidden="true" /> Stop</button>
              ) : null}
            </div>
            {result.label ? <p className="study__range">{result.label}</p> : null}
            {/* A quiz appears when it's complete, so the answers aren't shown as it is written. */}
            {streaming && (result.task === 'quiz' || !result.text) ? (
              <LoadingSpinner label={result.task === 'quiz' ? 'Writing your quiz…' : 'Reading…'} inline size="sm" />
            ) : null}
            {result.task === 'quiz'
              ? result.status === 'done' && <QuizCard text={result.text} />
              : result.text && <p className="study__text">{result.text}</p>}
            {result.status === 'error' ? <p className="study__error" role="alert">{result.error}</p> : null}
            {result.status === 'stopped' ? <p className="study__hint">Stopped.</p> : null}
            {result.cut ? <p className="study__hint">This answer was cut short.</p> : null}
          </section>
        ) : null}

        {!job ? <p className="study__hint">Tip: select a sentence on the page to explain it or read it in Telugu.</p> : null}
        <p className="study__hint">AI can make mistakes. Check the page when it matters.</p>
      </div>
    </aside>
  );
}
