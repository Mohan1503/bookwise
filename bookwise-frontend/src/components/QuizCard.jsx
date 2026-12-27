import { useMemo, useState } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import { parseQuiz } from '../services/quiz';
import './QuizCard.css';

/** A multiple-choice quiz written by the AI: pick an answer to see if it's right and why. */
export default function QuizCard({ text }) {
  const questions = useMemo(() => parseQuiz(text), [text]);
  const [chosen, setChosen] = useState({});

  // The AI didn't keep to the layout: show what it wrote rather than nothing.
  if (!questions.length) return <p className="quiz__plain">{text}</p>;

  const answered = Object.keys(chosen).length;
  const correct = questions.filter((question, index) => chosen[index] === question.answer).length;

  return (
    <div className="quiz">
      <ol className="quiz__list">
        {questions.map((question, index) => {
          const pick = chosen[index];
          return (
            <li key={question.question} className="quiz__item">
              <p className="quiz__question">{index + 1}. {question.question}</p>
              <div className="quiz__options" role="group" aria-label={`Answers to question ${index + 1}`}>
                {question.options.map((option) => {
                  const right = pick && option.letter === question.answer;
                  const wrong = pick === option.letter && !right;
                  return (
                    <button
                      key={option.letter}
                      type="button"
                      className={`quiz__option${right ? ' is-right' : ''}${wrong ? ' is-wrong' : ''}`}
                      onClick={() => setChosen((current) => ({ ...current, [index]: option.letter }))}
                      disabled={Boolean(pick)}
                    >
                      <span className="quiz__letter">{option.letter}</span>
                      <span>{option.text}</span>
                      {right ? <Check size={16} aria-label="Correct answer" /> : null}
                      {wrong ? <X size={16} aria-label="Your answer, not correct" /> : null}
                    </button>
                  );
                })}
              </div>
              {pick && question.why ? <p className="quiz__why" role="status">{question.why}</p> : null}
            </li>
          );
        })}
      </ol>
      {answered === questions.length ? (
        <div className="quiz__score" role="status">
          <strong>You got {correct} out of {questions.length}</strong>
          <button type="button" className="quiz__retry" onClick={() => setChosen({})}>
            <RotateCcw size={14} aria-hidden="true" /> Try again
          </button>
        </div>
      ) : null}
    </div>
  );
}
