// Training CUPS print system: printer office (jobs wait in the queue) and a virtual pdf printer (prints to ~/PDF).
import type { CmdFn, Ctx, Shell } from '../shell'
import { basename } from '../vfs'
import { getopt } from './util'

interface Job { id: number; printer: string; user: string; name: string; size: number; copies: number }
interface PrintState { next: number; jobs: Job[]; def: string }
const PRINTERS = ['office', 'pdf']
const DATE = 'Mon 23 Nov 2026 12:00:00 PM UTC'

function st(sh: Shell): PrintState {
  const rt = sh.rt as typeof sh.rt & { print?: PrintState }
  rt.print ??= { next: 1, jobs: [], def: 'office' }
  return rt.print
}

/** Shared part of lp and lpr: send files (or stdin) to the printer. */
async function submit(c: Ctx, printer: string, files: string[], copies: number, title?: string): Promise<Job[] | null> {
  const sh = c.sh
  const s = st(sh)
  if (!PRINTERS.includes(printer)) { c.err.write(`${c.name}: Error - The printer or class does not exist.\n`); return null }
  const docs: { name: string; text: string }[] = []
  if (!files.length) docs.push({ name: title ?? '(stdin)', text: c.stdin ? c.stdin.rest() : '' })
  for (const f of files) {
    const n = sh.fs.lookup(sh.abs(f))
    if (!n || n.t !== 'f') { c.err.write(`${c.name}: Error - unable to access "${f}" - No such file or directory\n`); return null }
    try { docs.push({ name: title ?? basename(f), text: sh.fs.read(sh.abs(f), sh.user) }) } catch { c.err.write(`${c.name}: Error - unable to access "${f}" - Permission denied\n`); return null }
  }
  const made: Job[] = []
  for (const d of docs) {
    const job: Job = { id: s.next++, printer, user: sh.user, name: d.name, size: Math.max(1024, new TextEncoder().encode(d.text).length), copies }
    made.push(job)
    if (printer === 'pdf') {
      // the virtual printer writes straight to a file
      const dir = sh.home + '/PDF'
      sh.fs.mkdirp(dir, sh.user)
      const base = d.name.replace(/\.[^.]*$/, '').replace(/[^\p{L}\p{N}_-]+/gu, '_') || 'job'
      sh.fs.write(`${dir}/${base}-job${job.id}.pdf`, `%PDF-1.4\n% practice print job, copies: ${copies}\n${d.text}`, sh.user)
    } else s.jobs.push(job)
  }
  return made
}

const lpr: CmdFn = async c => {
  const o = getopt(c.args, 'lhr', 'P#T', {})
  const copies = Math.max(1, Number(o.o['#'] ?? 1))
  return (await submit(c, String(o.o.P ?? st(c.sh).def), o.rest, copies, o.o.T ? String(o.o.T) : undefined)) ? 0 : 1
}

const lp: CmdFn = async c => {
  const o = getopt(c.args, 's', 'dntP', {})
  const printer = String(o.o.d ?? st(c.sh).def)
  const jobs = await submit(c, printer, o.rest, Math.max(1, Number(o.o.n ?? 1)), o.o.t ? String(o.o.t) : undefined)
  if (!jobs) return 1
  if (!o.o.s) for (const j of jobs) c.out.write(`request id is ${printer}-${j.id} (1 file(s))\n`)
  return 0
}

const lpq: CmdFn = c => {
  const o = getopt(c.args, 'al', 'P', {})
  const s = st(c.sh)
  const show = o.o.a ? PRINTERS : [String(o.o.P ?? s.def)]
  for (const p of show) {
    if (!PRINTERS.includes(p)) { c.err.write(`lpq: Unknown destination "${p}".\n`); return 1 }
    const js = s.jobs.filter(j => j.printer === p)
    c.out.write(`${p} is ready${js.length ? ' and printing' : ''}\n`)
    if (!js.length) { c.out.write('no entries\n'); continue }
    c.out.write('Rank    Owner   Job     File(s)                         Total Size\n')
    js.forEach((j, i) => c.out.write(`${(i === 0 ? 'active' : `${i}${i === 1 ? 'st' : i === 2 ? 'nd' : i === 3 ? 'rd' : 'th'}`).padEnd(8)}${j.user.padEnd(8)}${String(j.id).padEnd(8)}${j.name.padEnd(32)}${j.size * j.copies} bytes\n`))
  }
  return 0
}

const lpstat: CmdFn = c => {
  const s = st(c.sh)
  const a = c.args
  const all = a.includes('-t')
  const out: string[] = []
  if (all || a.includes('-r')) out.push('scheduler is running')
  if (all || a.includes('-d')) out.push(`system default destination: ${s.def}`)
  if (all || a.includes('-v')) out.push('device for office: ipp://192.168.1.40/ipp/print', 'device for pdf: cups-pdf:/')
  if (all || a.includes('-a')) for (const p of PRINTERS) out.push(`${p} accepting requests since ${DATE}`)
  if (all || a.includes('-p')) for (const p of PRINTERS) {
    const busy = s.jobs.find(j => j.printer === p)
    out.push(busy ? `printer ${p} now printing ${p}-${busy.id}.  enabled since ${DATE}` : `printer ${p} is idle.  enabled since ${DATE}`)
  }
  if (all || a.includes('-o') || !a.length) for (const j of s.jobs) out.push(`${(j.printer + '-' + j.id).padEnd(16)}${j.user.padEnd(10)}${String(j.size * j.copies).padStart(8)}   ${DATE}`)
  if (out.length) c.out.write(out.join('\n') + '\n')
  return 0
}

/** cancel office-3 | cancel 3 | cancel -a [printer];  lprm 3 | lprm - */
const cancelJobs = (c: Ctx, ids: string[], everything: boolean): number => {
  const s = st(c.sh)
  if (everything) { const before = s.jobs.length; s.jobs = s.jobs.filter(j => j.user !== c.sh.user && c.sh.user !== 'root'); return before === s.jobs.length ? 0 : 0 }
  let rc = 0
  const targets = ids.length ? ids : s.jobs.length ? [String(s.jobs.filter(j => j.user === c.sh.user).slice(-1)[0]?.id ?? '')] : []
  for (const t of targets) {
    const id = Number(t.replace(/^.*-/, ''))
    const j = s.jobs.find(x => x.id === id)
    if (!j) { c.err.write(`${c.name}: ${c.name === 'cancel' ? `Job #${t}` : t}: ${c.name === 'cancel' ? 'does not exist' : 'Job not found'}.\n`); rc = 1; continue }
    if (j.user !== c.sh.user && c.sh.user !== 'root') { c.err.write(`${c.name}: Forbidden\n`); rc = 1; continue }
    s.jobs = s.jobs.filter(x => x !== j)
  }
  return rc
}
const cancel: CmdFn = c => cancelJobs(c, c.args.filter(a => !a.startsWith('-') && !PRINTERS.includes(a)), c.args.includes('-a'))
const lprm: CmdFn = c => cancelJobs(c, c.args.filter(a => a !== '-' && !a.startsWith('-P')), c.args.includes('-'))

export const printCommands: Record<string, CmdFn> = { lpr, lp, lpq, lpstat, cancel, lprm }
