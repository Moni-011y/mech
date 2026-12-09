import { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import type { QuizQuestion } from './gdtContent';

export default function QuizCard({ title, questions }: { title: string; questions: QuizQuestion[] }) {
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const [submitted, setSubmitted] = useState(false);

  const score = picked.reduce<number>((n, p, i) => (p === questions[i].answer ? n + 1 : n), 0);
  const allAnswered = picked.every((p) => p !== null);

  return (
    <div className="rounded-3xl border border-blue-100 bg-white p-5 sm:p-7 shadow-md space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-blue-600">Knowledge check</div>
          <h3 className="text-xl font-extrabold text-slate-900">{title}</h3>
        </div>
        {submitted && (
          <div className="rounded-full bg-blue-600 px-4 py-1.5 text-sm font-bold text-white">
            Score {score} / {questions.length}
          </div>
        )}
      </div>

      {questions.map((q, qi) => (
        <div key={q.q} className="space-y-2.5">
          <div className="text-base font-bold text-slate-900">
            {qi + 1}. {q.q}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {q.options.map((o, oi) => {
              const chosen = picked[qi] === oi;
              const right = submitted && oi === q.answer;
              const wrong = submitted && chosen && oi !== q.answer;
              return (
                <button
                  key={o}
                  type="button"
                  disabled={submitted}
                  onClick={() => setPicked((p) => p.map((v, i) => (i === qi ? oi : v)))}
                  className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-left text-[15px] font-semibold transition ${
                    right
                      ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                      : wrong
                        ? 'border-red-300 bg-red-50 text-red-700'
                        : chosen
                          ? 'border-blue-500 bg-blue-50 text-blue-800'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/60'
                  }`}
                >
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-current text-xs font-bold">
                    {String.fromCharCode(65 + oi)}
                  </span>
                  <span className="flex-1">{o}</span>
                  {right && <CheckCircle2 size={18} />}
                  {wrong && <XCircle size={18} />}
                </button>
              );
            })}
          </div>
          {submitted && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-[14px] text-slate-700">
              <strong className={picked[qi] === q.answer ? 'text-emerald-700' : 'text-red-600'}>
                {picked[qi] === q.answer ? 'Correct. ' : `Correct answer: ${q.options[q.answer]}. `}
              </strong>
              {q.explanation}
            </div>
          )}
        </div>
      ))}

      <div className="flex gap-3">
        {!submitted ? (
          <button
            type="button"
            disabled={!allAnswered}
            onClick={() => setSubmitted(true)}
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Submit answers
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setPicked(questions.map(() => null));
              setSubmitted(false);
            }}
            className="rounded-xl border border-blue-200 bg-white px-5 py-2.5 text-sm font-bold text-blue-700 hover:bg-blue-50"
          >
            Try again
          </button>
        )}
      </div>
    </div>
  );
}
