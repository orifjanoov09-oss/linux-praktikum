import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { allTasks, readyChapters, chapterTaskIds, scenarioId } from '../content'
import { useStats, useStore } from '../lib/store'
import { authEnabled } from '../lib/supabase'
import { Icon, Ring } from '../ui/bits'
import { LANGS, useI18n, type Key } from '../i18n'

export default function Profile() {
  const { t, lang, setLang } = useI18n()
  const { solved, xp, level, intoLevel } = useStats()
  const { theme, setTheme, user, signOut, resetProgress, sync } = useStore()
  const [confirm, setConfirm] = useState(false)
  const total = allTasks().length
  const chaptersDone = readyChapters().filter(c => chapterTaskIds(c).every(i => solved.has(i))).length
  const scenarios = readyChapters().filter(c => solved.has(scenarioId(c))).length

  const badges = useMemo((): { id: string; name: Key; desc: Key; ok: boolean }[] => [
    { id: 'first', name: 'badge.first', desc: 'badge.firstD', ok: solved.size >= 1 },
    { id: 'ten', name: 'badge.ten', desc: 'badge.tenD', ok: solved.size >= 10 },
    { id: 'fifty', name: 'badge.fifty', desc: 'badge.fiftyD', ok: solved.size >= 50 },
    { id: 'hundred', name: 'badge.hundred', desc: 'badge.hundredD', ok: solved.size >= 100 },
    { id: 'chapter', name: 'badge.chapter', desc: 'badge.chapterD', ok: chaptersDone >= 1 },
    { id: 'five', name: 'badge.five', desc: 'badge.fiveD', ok: chaptersDone >= 5 },
    { id: 'scenario', name: 'badge.scenario', desc: 'badge.scenarioD', ok: scenarios >= 1 },
    { id: 'expert', name: 'badge.expert', desc: 'badge.expertD', ok: scenarios >= 3 },
  ], [solved, chaptersDone, scenarios])

  return (
    <div className="page narrow profile">
      <header className="page-h"><h1>{t('profile.title')}</h1></header>
      <section className="stats">
        <div className="stat card"><Ring value={intoLevel} total={120} size={72} label={t('level.toNext', { n: 120 - intoLevel })} /><div><b>{t('level', { n: level })}</b><span className="muted">{t('level.xpLeft', { xp, left: 120 - intoLevel })}</span></div></div>
        <div className="stat card"><Ring value={solved.size} total={total} size={72} /><div><b>{t('count.of', { a: solved.size, b: total })}</b><span className="muted">{t('profile.tasksDone')}</span></div></div>
      </section>

      <section>
        <h2 className="h-sec">{t('profile.badges')}</h2>
        <ul className="badges">
          {badges.map(b => <li key={b.id} className={'badge card' + (b.ok ? ' on' : '')}><Icon name={b.ok ? 'star' : 'lock'} size={22} /><b>{t(b.name)}</b><span className="muted small">{t(b.desc)}</span></li>)}
        </ul>
      </section>

      {authEnabled && (
        <section className="settings card">
          <h2>{t('profile.account')}</h2>
          {user
            ? (
              <>
                <div className="row-set">
                  <span>{t('profile.signedAs', { email: user.email })}</span>
                  <button className="btn" onClick={() => void signOut()}><Icon name="out" size={16} />{t('profile.signOut')}</button>
                </div>
                <div className="row-set">
                  <span>{t('profile.sync')}</span>
                  <span className="muted" role="status">{t(`profile.sync.${sync}`)}</span>
                </div>
              </>
            )
            : (
              <div className="row-set">
                <span className="muted">{t('profile.guest')}</span>
                <Link className="btn primary" to="/login"><Icon name="in" size={16} />{t('auth.signIn')}</Link>
              </div>
            )}
        </section>
      )}

      <section className="settings card">
        <h2>{t('profile.settings')}</h2>
        <div className="row-set">
          <span>{t('profile.language')}</span>
          <div className="seg" role="group" aria-label={t('profile.language')}>
            {LANGS.map(l => <button key={l.id} lang={l.id} aria-pressed={lang === l.id} onClick={() => setLang(l.id)}>{l.label}</button>)}
          </div>
        </div>
        <div className="row-set">
          <span>{t('profile.theme')}</span>
          <div className="seg" role="group" aria-label={t('profile.themeLabel')}>
            <button aria-pressed={theme === 'dark'} onClick={() => setTheme('dark')}><Icon name="moon" size={16} />{t('profile.dark')}</button>
            <button aria-pressed={theme === 'light'} onClick={() => setTheme('light')}><Icon name="sun" size={16} />{t('profile.light')}</button>
          </div>
        </div>
        {!user && (
          <div className="row-set">
            <span>{t('profile.sync')}</span>
            <span className="muted">{t(`profile.sync.${sync}`)}</span>
          </div>
        )}
        <div className="row-set">
          {!confirm ? <button className="btn ghost danger" onClick={() => setConfirm(true)}>{t(user ? 'profile.resetAccount' : 'profile.reset')}</button> : (
            <span className="confirm" role="group" aria-label={t(user ? 'profile.resetAccount' : 'profile.reset')}>
              <span>{user ? t('profile.resetAskSynced') : t('profile.resetAsk')}</span>
              <button className="btn danger sm" onClick={() => { void resetProgress(); setConfirm(false) }}>{t('profile.resetYes')}</button>
              <button className="btn sm ghost" onClick={() => setConfirm(false)}>{t('profile.cancel')}</button>
            </span>
          )}
        </div>
      </section>
    </div>
  )
}
