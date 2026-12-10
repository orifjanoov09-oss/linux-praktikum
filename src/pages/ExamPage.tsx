import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { parts } from '../content'
import { useStore } from '../lib/store'
import { Icon, useToast } from '../ui/bits'
import { Scene } from '../ui/Scene'
import { md } from '../ui/Md'
import { useT } from '../i18n'

export default function ExamPage() {
  const part = parts().find(p => p.id === Number(useParams().part))
  if (!part?.exam) return <Navigate to="/course" replace />
  return <ExamView key={part.id} partId={part.id} />
}

function ExamView({ partId }: { partId: number }) {
  const t = useT()
  const exam = parts().find(p => p.id === partId)!.exam!
  const { progress, markExam } = useStore()
  const toast = useToast()
  const [scenes, setScenes] = useState<Set<number>>(new Set())
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [graded, setGraded] = useState<boolean | null>(null)
  const passed = progress.exams.includes(exam.id)
  const practiceDone = scenes.size >= exam.scenes.length

  const grade = () => {
    const right = exam.quiz.filter((q, i) => answers[i] === q.answer).length
    const ok = right >= Math.ceil(exam.quiz.length * 0.75)
    setGraded(ok)
    if (ok && !passed) { markExam(exam.id); toast(t('exam.passed'), 'xp') }
  }

  return (
    <div className="page narrow">
      <Link className="back" to="/course">{t('exam.back')}</Link>
      <header className="page-h">
        {exam.untranslated && <span className="pill" style={{ width: 'fit-content' }}>{t('course.untranslated')}</span>}
        <h1>{exam.title}</h1>
        <p className="lead">{t('exam.lead')}</p>
        {passed && <p className="banner"><Icon name="check" size={18} />{t('exam.already')}</p>}
      </header>
      {exam.scenes.map((s, i) => (
        <section key={i}>
          <h2 className="h-sec">{t('exam.practice', { title: s.title })}</h2>
          <Scene id={`exam:${exam.id}:${i}`} scene={s} onDone={() => setScenes(x => new Set(x).add(i))} />
        </section>
      ))}
      <section className="card" style={{ padding: 20 }}>
        <h2 className="h-sec">{t('exam.questions')}</h2>
        {!practiceDone && <p className="muted"><Icon name="lock" size={15} /> {t('exam.locked')}</p>}
        {practiceDone && (
          <>
            {exam.quiz.map((q, i) => (
              <fieldset key={i} className="quiz-q" style={{ border: 0, padding: 0, margin: '0 0 16px' }}>
                <legend>{i + 1}. {md(q.q)}</legend>
                {q.options.map((o, j) => (
                  <button key={j} type="button" aria-pressed={answers[i] === j}
                    className={'opt' + (graded === null ? (answers[i] === j ? ' sel' : '') : j === q.answer && answers[i] === j ? ' right' : answers[i] === j ? ' wrong' : '')}
                    onClick={() => { setAnswers(a => ({ ...a, [i]: j })); setGraded(null) }}>
                    <span className="mk" />{md(o)}
                  </button>
                ))}
                {graded !== null && answers[i] !== q.answer && <p className="why">{md(q.why)}</p>}
              </fieldset>
            ))}
            <div className="actions">
              <button className="btn primary" disabled={Object.keys(answers).length < exam.quiz.length} onClick={grade}>{t('exam.check')}</button>
              {graded === true && <span className="banner"><Icon name="check" size={18} />{t('exam.passed')}</span>}
              {graded === false && <span className="banner bad">{t('exam.failed')}</span>}
            </div>
          </>
        )}
      </section>
    </div>
  )
}
