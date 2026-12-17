import { useMemo } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { quests } from '../content/quests'
import { SCENARIO_XP, useStats, useStore } from '../lib/store'
import { Icon, useToast } from '../ui/bits'
import { Scene } from '../ui/Scene'
import { useI18n } from '../i18n'

export default function QuestPage() {
  const { t, lang } = useI18n()
  const { id } = useParams()
  const list = useMemo(() => quests(lang), [lang])
  const { solved } = useStats()
  const { markSolved } = useStore()
  const toast = useToast()
  const quest = list.find(q => q.id === id)
  if (id && !quest) return <Navigate to="/quests" replace />

  if (quest) return (
    <div className="page narrow">
      <header className="page-h">
        <span className="kicker"><Link to="/quests">← {t('quest.all')}</Link></span>
        <h1>{quest.title}</h1>
        <p className="lead">{quest.intro}</p>
      </header>
      <Scene key={quest.id} id={`quest:${quest.id}`} report={quest.id} scene={quest.scene} onDone={() => { if (markSolved(quest.id)) toast(t('chapter.scenarioToast', { xp: SCENARIO_XP }), 'xp') }} />
    </div>
  )

  return (
    <div className="page narrow">
      <header className="page-h">
        <h1>{t('quest.title')}</h1>
        <p className="lead">{t('quest.lead', { xp: SCENARIO_XP })}</p>
      </header>
      <ol className="chlist">
        {list.map((q, i) => (
          <li key={q.id}>
            <Link to={`/quest/${q.id}`} className="chrow">
              <span className="chn">{String(i + 1).padStart(2, '0')}</span>
              <span className="chb"><b>{q.title}</b><span>{q.intro}</span></span>
              {solved.has(q.id) && <span className="pill ok"><Icon name="check" size={12} />{t('chapter.scenarioDone')}</span>}
            </Link>
          </li>
        ))}
      </ol>
    </div>
  )
}
