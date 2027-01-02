import { useEffect, useRef, useState } from 'react';
import { GraduationCap, Languages, Lightbulb, ScrollText, Send, Sparkles, Square, X } from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { studyBook } from '../services/aiReaderService';
import LoadingSpinner from './LoadingSpinner';
import QuizCard from './QuizCard';
import './StudyPanel.css';

const SELECTION_TASKS = ['simplify', 'explain', 'translate'];
const QUICK_ASKS = ['Make it even simpler', 'Give me an example', 'What are the hard words?'];
const HEADINGS = { simplify: 'In simple words', explain: 'Explanation', translate: 'Telugu translation', summary: 'Summary', quiz: 'Quiz' };

/** The AI is asked for plain text but sometimes writes *stars* around a title. */
const plain = (text) => text.replace(/\*{1,2}([^*\n]+)\*{1,2}/g, '$1');

/**
 * The reader's AI study panel: rewrites the text just selected in simple words,
 * explains or translates it, and answers follow-up questions about it. It also summarises or
 * makes a quiz from the chapter (or the last few pages) being read.
 *
 * Without a `bookId` the text comes from the reader's own PDF: only help with a selection.
 *
 * `job` ({ task, text, page, around }) starts straight away; give the panel a new `key` for each job.
 */
export default function StudyPanel({ bookId, part, job = null, onClose }) {
  const [language, setLanguage] = useLocalStorage('bookwise.ai.language', 'en');
  const [result, setResult] = useState(job ? { task: job.task, label: '', text: '', status: 'streaming' } : null);
  const [chat, setChat] = useState([]); // follow-up questions: { id, question, text, status }
  const [question, setQuestion] = useState('');
  const abortRef = useRef(null);
  const streaming = result?.status === 'streaming' || chat.some((turn) => turn.status === 'streaming');

  // The server has a library book's pages, but never a reader's own PDF. Stories have no page
  // numbers, so they send the sentences around the selection too.
  const selection = job && { text: job.text, ...(bookId && job.page ? { pageFrom: job.page } : { around: job.around }) };

  /** Send one request; `change(fn)` updates whatever shows its answer. */
  async function stream(request, change) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const update = (patch) => {
      if (abortRef.current === controller) change((current) => ({ ...current, ...patch(current) }));
    };
    try {
      await studyBook({
        bookId,
        ...request,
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

  function run(task) {
    const selected = SELECTION_TASKS.includes(task);
    setChat([]);
    setResult({ task, label: selected ? '' : part.label, text: '', status: 'streaming' });
    return stream(
      {
        task,
        language: task === 'translate' ? 'te' : language,
        ...(selected ? selection : { pageFrom: part.from, pageTo: part.to }),
      },
      setResult,
    );
  }

  function ask(asked) {
    const text = asked.trim();
    if (!text || streaming) return;
    const id = Date.now();
    const history = [
      { role: 'assistant', content: result.text },
      ...chat.filter((turn) => turn.text).flatMap((turn) => [
        { role: 'user', content: turn.question },
        { role: 'assistant', content: turn.text },
      ]),
    ];
    setQuestion('');
    setChat((turns) => [...turns, { id, question: text, text: '', status: 'streaming' }]);
    stream(
      {
        task: 'followup',
        language: result.task === 'translate' ? 'te' : language,
        ...selection,
        question: text,
        history: history.slice(-5),
      },
      (next) => setChat((turns) => turns.map((turn) => (turn.id === id ? next(turn) : turn))),
    );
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
              <button type="button" className="study__main-action" onClick={() => run('simplify')} disabled={streaming}>
                <Sparkles size={16} aria-hidden="true" /> Make it simple
              </button>
              <button type="button" onClick={() => run('explain')} disabled={streaming}>
                <Lightbulb size={16} aria-hidden="true" /> Explain
              </button>
              <button type="button" onClick={() => run('translate')} disabled={streaming}>
                <Languages size={16} aria-hidden="true" /> To Telugu
              </button>
            </div>
          </>
        ) : null}

        {!job ? <p className="study__part">{part.label}</p> : null}
        {!job ? <div className="study__actions">
          <button type="button" onClick={() => run('summary')} disabled={streaming}>
            <ScrollText size={16} aria-hidden="true" /> Summarise
          </button>
          <button type="button" onClick={() => run('quiz')} disabled={streaming}>
            <GraduationCap size={16} aria-hidden="true" /> Quiz me
          </button>
        </div> : null}

        {result ? (
          <section className="study__result" aria-label={HEADINGS[result.task]}>
            <div className="study__result-head">
              <h3>{HEADINGS[result.task]}</h3>
              {result.status === 'streaming' ? (
                <button type="button" onClick={() => abortRef.current?.abort()}><Square size={11} aria-hidden="true" /> Stop</button>
              ) : null}
            </div>
            {result.label ? <p className="study__range">{result.label}</p> : null}
            {/* A quiz appears when it's complete, so the answers aren't shown as it is written. */}
            {result.status === 'streaming' && (result.task === 'quiz' || !result.text) ? (
              <LoadingSpinner label={result.task === 'quiz' ? 'Writing your quiz…' : 'Reading…'} inline size="sm" />
            ) : null}
            {result.task === 'quiz'
              ? result.status === 'done' && <QuizCard text={result.text} />
              : result.text && <p className="study__text">{plain(result.text)}</p>}
            {result.status === 'error' ? <p className="study__error" role="alert">{result.error}</p> : null}
            {result.status === 'stopped' ? <p className="study__hint">Stopped.</p> : null}
            {result.cut ? <p className="study__hint">This answer was cut short.</p> : null}
          </section>
        ) : null}

        {job && result?.status === 'done' && result.text && SELECTION_TASKS.includes(result.task) ? (
          <section className="study__chat" aria-label="Ask more about this passage">
            {chat.map((turn) => (
              <div key={turn.id} className="study__turn">
                <p className="study__asked">{turn.question}</p>
                {turn.status === 'streaming' && !turn.text ? <LoadingSpinner label="Thinking…" inline size="sm" /> : null}
                {turn.text ? <p className="study__text">{plain(turn.text)}</p> : null}
                {turn.status === 'error' ? <p className="study__error" role="alert">{turn.error}</p> : null}
                {turn.status === 'stopped' ? <p className="study__hint">Stopped.</p> : null}
                {turn.cut ? <p className="study__hint">This answer was cut short.</p> : null}
              </div>
            ))}
            <p className="study__part">Still not clear? Ask more</p>
            <div className="study__quick">
              {QUICK_ASKS.map((text) => (
                <button key={text} type="button" onClick={() => ask(text)} disabled={streaming}>{text}</button>
              ))}
            </div>
            <form
              className="study__ask"
              onSubmit={(event) => {
                event.preventDefault();
                ask(question);
              }}
            >
              <label className="sr-only" htmlFor="study-question">Your question about this passage</label>
              <input
                id="study-question"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                maxLength={500}
                placeholder="Ask about this passage"
                autoComplete="off"
              />
              {streaming ? (
                <button type="button" onClick={() => abortRef.current?.abort()} aria-label="Stop"><Square size={14} /></button>
              ) : (
                <button type="submit" disabled={!question.trim()} aria-label="Send question"><Send size={16} /></button>
              )}
            </form>
          </section>
        ) : null}

        {!job ? <p className="study__hint">Tip: select a line or paragraph on the page to see it in simple words, have it explained or read it in Telugu.</p> : null}
        {!bookId ? (
          <p className="study__hint">
            Your PDF stays on this device. Only the text you selected, a little of the page around it and your
            questions are sent to the AI.
          </p>
        ) : null}
        {job ? <p className="study__hint">Each answer uses one of your 10 AI requests an hour (20 a day).</p> : null}
        <p className="study__hint">AI can make mistakes. Check the page when it matters.</p>
      </div>
    </aside>
  );
}
