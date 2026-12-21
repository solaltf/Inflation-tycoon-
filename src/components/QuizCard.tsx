// Mini-quiz « Conseil de crise » : carte flottante (1 question, 3 choix, feedback 1 ligne). Le temps est en pause.

import type { QuizTrigger } from '../engine';
import type { QuizQuestion } from '../game/quiz';
import type { QuizAnswer } from '../game/useGame';

interface Props {
  trigger: QuizTrigger | null;
  question: QuizQuestion | null;
  answer: QuizAnswer | null;
  onPick: (i: number) => void;
  onContinue: () => void;
}

export function QuizCard({ trigger, question, answer, onPick, onContinue }: Props) {
  const q = answer?.question ?? question;
  if (!q) return null;
  const reason = trigger?.reason === 'critical' ? '⚠️ Alerte' : '🕑 Point d’étape';
  return (
    <div className="quiz card" role="dialog" aria-modal="false" aria-label="Conseil de crise">
      <header>
        <b>Conseil de crise</b>
        <span className="chip">{reason}</span>
      </header>
      <p className="quiz-q">{q.q}</p>
      <div className="choices">
        {q.choices.map((c, i) => {
          const state = !answer ? '' : i === q.answer ? 'right' : i === answer.picked ? 'wrong' : 'dim';
          return (
            <button key={c} className={`btn choice ${state}`} disabled={!!answer} onClick={() => onPick(i)}>
              <span className="choice-mark" aria-hidden="true">
                {state === 'right' ? '✓' : state === 'wrong' ? '✗' : String.fromCharCode(65 + i)}
              </span>
              {c}
            </button>
          );
        })}
      </div>
      {answer && (
        <footer>
          <p className="feedback" role="status">
            {answer.correct ? '✓ Bonne réponse. ' : ''}
            {q.feedback}
          </p>
          <p className="quiz-ref">📖 {q.ref}</p>
          <button className="btn primary" autoFocus onClick={onContinue}>
            Continuer
          </button>
        </footer>
      )}
    </div>
  );
}
