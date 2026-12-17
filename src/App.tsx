import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { useStore, useStats } from './lib/store'
import { authEnabled } from './lib/supabase'
import { Icon } from './ui/bits'
import { useT, type Key } from './i18n'
import Login from './pages/Login'
import Home from './pages/Home'
import MapPage from './pages/MapPage'
import ChapterPage from './pages/ChapterPage'
import TopicPage from './pages/TopicPage'
import Sandbox from './pages/Sandbox'
import QuestPage from './pages/QuestPage'
import Profile from './pages/Profile'
import ExamPage from './pages/ExamPage'
import ReviewPage from './pages/ReviewPage'
import ReferencePage from './pages/ReferencePage'
import { allTopics } from './content'
import { dueTopics } from './lib/review'

const RAIL_KEY = 'lp.rail'
const readRail = () => { try { return localStorage.getItem(RAIL_KEY) === 'open' } catch { return false } }

interface NavItem { to: string; icon: string; label: Key; short?: Key; end?: boolean; badge?: number }

export default function App() {
  const t = useT()
  const { sync, progress, user, recovery } = useStore()
  const due = useMemo(() => dueTopics(progress.rev, allTopics()).length, [progress.rev])
  const { level, intoLevel } = useStats()
  const loc = useLocation()
  // collapsed to icons by default: on a laptop the text and terminal need the room
  const [open, setOpen] = useState(readRail)
  useEffect(() => { try { localStorage.setItem(RAIL_KEY, open ? 'open' : 'closed') } catch { /* private mode */ } }, [open])
  useEffect(() => { document.title = t('app.name') }, [t])
  const fixed = loc.pathname.startsWith('/topic/') || (loc.pathname === '/review' && due > 0)
  const nav: NavItem[] = [
    { to: '/', icon: 'home', label: 'nav.home', short: 'nav.homeShort', end: true },
    { to: '/course', icon: 'book', label: 'nav.course' },
    { to: '/review', icon: 'repeat', label: 'nav.review', short: 'nav.reviewShort', badge: due },
    { to: '/reference', icon: 'search', label: 'nav.reference', short: 'nav.referenceShort' },
    { to: '/sandbox', icon: 'term', label: 'nav.sandbox', short: 'nav.sandboxShort' },
    { to: '/profile', icon: 'user', label: 'nav.profile' },
  ]
  // a password-reset link signs the user in mid-flow: the new password must be chosen before anything else
  if (recovery && loc.pathname !== '/login') return <Navigate to="/login" replace />
  return (
    <div className="app">
      <a className="skip" href="#main">{t('app.skip')}</a>
      <aside className={'rail' + (open ? ' open' : '')} aria-label={t('nav.sections')}>
        <NavLink to="/" className="logo" aria-label={t('nav.homeLabel')}>&gt;_</NavLink>
        <button className="ri" onClick={() => setOpen(o => !o)} aria-expanded={open} title={open ? t('nav.collapsePanel') : t('nav.expandPanel')}>
          <Icon name="menu" /><span className="lbl">{open ? t('nav.collapse') : t('nav.expand')}</span>
        </button>
        {nav.slice(0, 5).map(n => (
          <NavLink key={n.to} to={n.to} end={n.end} className="ri" title={n.badge ? `${t(n.label)}: ${n.badge}` : t(n.label)}>
            <Icon name={n.icon} /><span className="lbl">{t(n.label)}</span>
            {!!n.badge && <span className="nav-count" aria-label={t('nav.dueToday', { n: n.badge })}>{n.badge}</span>}
          </NavLink>
        ))}
        <div className="grow" />
        <div className="rail-xp">
          {t('level', { n: level })} · {intoLevel}/120
          <div className="bar"><i style={{ width: `${(intoLevel / 120) * 100}%` }} /></div>
          <div className="small" style={{ marginTop: 6 }}>{t(`sync.${sync}`)}</div>
        </div>
        {authEnabled && !user && <NavLink to="/login" className="ri" title={t('nav.signIn')}><Icon name="in" /><span className="lbl">{t('nav.signIn')}</span></NavLink>}
        <NavLink to="/profile" className="ri" title={t('nav.profile')}><Icon name="user" /><span className="lbl">{t('nav.profile')}</span></NavLink>
      </aside>
      <main id="main" className={'main' + (fixed ? ' fixed' : '')} tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/course" element={<MapPage />} />
          <Route path="/map" element={<Navigate to="/course" replace />} />
          <Route path="/chapter/:id" element={<ChapterPage />} />
          <Route path="/topic/:id" element={<TopicPage />} />
          <Route path="/sandbox" element={<Sandbox />} />
          <Route path="/quests" element={<QuestPage />} />
          <Route path="/quest/:id" element={<QuestPage />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/exam/:part" element={<ExamPage />} />
          <Route path="/review" element={<ReviewPage />} />
          <Route path="/reference" element={<ReferencePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <nav className="tabbar" aria-label={t('nav.sections')}>
        {nav.map(n => (
          <NavLink key={n.to} to={n.to} end={n.end} className="tab-i" aria-label={n.badge ? `${t(n.label)}: ${t('nav.dueToday', { n: n.badge })}` : t(n.label)}>
            <Icon name={n.icon} /><span>{t(n.short ?? n.label)}</span>
            {!!n.badge && <span className="nav-count">{n.badge}</span>}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
