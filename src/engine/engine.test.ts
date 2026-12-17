import { describe, it, expect } from 'vitest'
import { createShell } from './base'
import type { FsSpec } from './vfs'

async function sh(spec: FsSpec = {}) {
  const s = await createShell(spec)
  const run = async (line: string) => {
    const r = await s.run(line)
    return r.chunks.map(c => c.s).join('').replace(/[[0-9;]*[mK]/g, '')
  }
  return { s, run }
}

describe('parser and expansion', () => {
  it('echo, quotes, variables', async () => {
    const { run } = await sh()
    expect(await run('echo hello   world')).toBe('hello world\n')
    expect(await run('echo "a   b"')).toBe('a   b\n')
    expect(await run("echo 'a $HOME'")).toBe('a $HOME\n')
    expect(await run('X=5; echo $X ${X}0 $((X*2))')).toBe('5 50 10\n')
    expect(await run('echo $(echo nested)')).toBe('nested\n')
    expect(await run('echo {a,b,c}{1,2}')).toBe('a1 a2 b1 b2 c1 c2\n')
    expect(await run('echo {1..4}')).toBe('1 2 3 4\n')
  })
  it('pipelines, redirection, logic', async () => {
    const { run } = await sh()
    await run('printf "b\\na\\nc\\na\\n" > f.txt')
    expect(await run('sort f.txt | uniq')).toBe('a\nb\nc\n')
    expect(await run('sort f.txt | uniq -c')).toBe('      2 a\n      1 b\n      1 c\n')
    await run('echo x >> f.txt')
    expect(await run('wc -l < f.txt')).toBe('5\n')
    expect(await run('false || echo ok')).toBe('ok\n')
    expect(await run('true && echo yes')).toBe('yes\n')
    expect(await run('ls nonexist 2> err.txt; cat err.txt')).toContain("cannot access 'nonexist'")
    expect(await run('echo hi > /dev/null; echo done')).toBe('done\n')
    expect(await run('ls nonexist 2>&1 | head -1')).toContain('cannot access')
  })
  it('globbing and ~', async () => {
    const { run } = await sh({ '/home/learner/a.txt': 'A', '/home/learner/b.txt': 'B', '/home/learner/c.md': 'C' })
    expect(await run('echo *.txt')).toBe('a.txt b.txt\n')
    expect(await run('echo [ab].txt')).toBe('a.txt b.txt\n')
    expect(await run('echo ~')).toBe('/home/learner\n')
    expect(await run('echo *.zzz')).toBe('*.zzz\n')
    expect(await run('echo "*.txt"')).toBe('*.txt\n')
  })
  it('history and !!', async () => {
    const { run } = await sh()
    await run('echo one')
    expect(await run('!!')).toBe('echo one\none\n')
  })
})

describe('files', () => {
  it('ls, cd, pwd, mkdir -p, cp, mv, rm', async () => {
    const { s, run } = await sh({ '/home/learner/docs/a.txt': 'text\n' })
    expect(await run('ls')).toBe('docs\n')
    await run('cd docs')
    expect(await run('pwd')).toBe('/home/learner/docs\n')
    await run('cp a.txt b.txt && mv b.txt c.txt')
    expect(await run('ls')).toBe('a.txt  c.txt\n')
    await run('mkdir -p x/y/z')
    expect(s.fs.lookup('/home/learner/docs/x/y/z')?.t).toBe('d')
    await run('rm c.txt; rm -r x')
    expect(await run('ls')).toBe('a.txt\n')
    expect(await run('rm nothing')).toContain('No such file or directory')
    expect(await run('cd -')).toBe('/home/learner\n')
  })
  it('ls -l and permissions', async () => {
    const { run } = await sh({ '/home/learner/s.sh': 'echo hi\n' })
    expect(await run('ls -l s.sh')).toMatch(/^-rw-r--r-- 1 learner users +8 \w{3} +\d+ [\d:]+ s\.sh\n$/)
    expect(await run('./s.sh')).toContain('Permission denied')
    await run('chmod +x s.sh')
    expect(await run('./s.sh')).toBe('hi\n')
    await run('chmod 600 s.sh')
    expect(await run('stat -c %a s.sh')).toBe('600\n')
    await run('chmod u+x,go-r s.sh')
    expect(await run('stat -c "%a %A" s.sh')).toBe('700 -rwx------\n')
  })
  it('symbolic and hard links', async () => {
    const { run } = await sh({ '/home/learner/a': 'data\n' })
    await run('ln -s a soft; ln a hard')
    expect(await run('cat soft hard')).toBe('data\ndata\n')
    expect(await run('ls -l soft')).toContain('soft -> a')
    await run('echo more >> a')
    expect(await run('cat hard')).toBe('data\nmore\n')
    expect(await run('ls -l a')).toMatch(/ 2 learner/)
  })
  it('find and xargs', async () => {
    const { run } = await sh({ '/home/learner/p/a.txt': 'a', '/home/learner/p/q/b.txt': 'b', '/home/learner/p/q/c.log': 'c' })
    expect(await run('find p -name "*.txt"')).toBe('p/a.txt\np/q/b.txt\n')
    expect(await run('find p -type d')).toBe('p\np/q\n')
    expect(await run('find p -name "*.txt" | xargs cat')).toBe('ab')
    expect(await run('find p -name "*.log" -exec echo FOUND {} \\;')).toBe('FOUND p/q/c.log\n')
    await run('find p -name "*.log" -delete')
    expect(await run('find p -type f | wc -l')).toBe('2\n')
  })
  it('tar and gzip', async () => {
    const { run } = await sh({ '/home/learner/d/a.txt': 'A\n', '/home/learner/d/b/c.txt': 'C\n' })
    await run('tar -czf d.tar.gz d')
    expect(await run('tar -tzf d.tar.gz')).toBe('d/\nd/a.txt\nd/b/\nd/b/c.txt\n')
    await run('rm -r d; tar -xzf d.tar.gz')
    expect(await run('cat d/b/c.txt')).toBe('C\n')
  })
})

describe('text', () => {
  const data = 'apple 3\nbanana 12\ncherry 7\napple 5\n'
  it('grep, sort, cut, tr, head/tail', async () => {
    const { run } = await sh({ '/home/learner/f.txt': data })
    expect(await run('grep apple f.txt')).toBe('apple 3\napple 5\n')
    expect(await run('grep -c apple f.txt')).toBe('2\n')
    expect(await run('grep -n -i BANANA f.txt')).toBe('2:banana 12\n')
    expect(await run('grep -v apple f.txt | wc -l')).toBe('2\n')
    expect(await run('sort -k2 -n f.txt | head -1')).toBe('apple 3\n')
    expect(await run('sort -rn -k2 f.txt | head -1')).toBe('banana 12\n')
    expect(await run('cut -d" " -f2 f.txt | paste -sd+')).toBe('3+12+7+5\n')
    expect(await run('echo hello | tr a-z A-Z')).toBe('HELLO\n')
    expect(await run('tail -n 1 f.txt')).toBe('apple 5\n')
    expect(await run('grep -E "^(a|b)" f.txt | wc -l')).toBe('3\n')
  })
  it('sed and awk', async () => {
    const { run } = await sh({ '/home/learner/f.txt': data })
    expect(await run("sed 's/apple/pear/' f.txt | head -1")).toBe('pear 3\n')
    expect(await run("sed -n '2p' f.txt")).toBe('banana 12\n')
    expect(await run("sed '1,2d' f.txt")).toBe('cherry 7\napple 5\n')
    expect(await run("awk '{print $1}' f.txt | head -2")).toBe('apple\nbanana\n')
    expect(await run("awk '{s+=$2} END {print s}' f.txt")).toBe('27\n')
    expect(await run("awk '$2 > 6 {print $1}' f.txt")).toBe('banana\ncherry\n')
    expect(await run("awk -F: '{print $1}' /etc/passwd | head -1")).toBe('root\n')
  })
  it('diff', async () => {
    const { run } = await sh({ '/home/learner/a': 'one\ntwo\n', '/home/learner/b': 'one\n2\n' })
    expect(await run('diff a b')).toBe('2c2\n< two\n---\n> 2\n')
  })
})

describe('scripts', () => {
  it('if, for, while, functions, case', async () => {
    const { run } = await sh()
    expect(await run('for i in 1 2 3; do echo n$i; done')).toBe('n1\nn2\nn3\n')
    expect(await run('i=0; while [ $i -lt 3 ]; do echo $i; i=$((i+1)); done')).toBe('0\n1\n2\n')
    expect(await run('if [ 3 -gt 2 ]; then echo big; else echo small; fi')).toBe('big\n')
    expect(await run('f() { echo "arg=$1"; }; f hello')).toBe('arg=hello\n')
    expect(await run('case abc in a*) echo A;; *) echo other;; esac')).toBe('A\n')
    expect(await run('for ((i=0;i<3;i++)); do echo $i; done')).toBe('0\n1\n2\n')
    expect(await run('[[ foo == f* ]] && echo match')).toBe('match\n')
  })
  it('multi-line input, heredoc, script file', async () => {
    const { s, run } = await sh()
    expect(s.isIncomplete('if true; then')).toBe(true)
    expect(s.isIncomplete('echo "abc')).toBe(true)
    expect(s.isIncomplete('cat <<EOF\nline')).toBe(true)
    await run("cat > hello.sh <<'EOF'\n#!/bin/bash\necho \"Hello, $1\"\nEOF")
    await run('chmod +x hello.sh')
    expect(await run('./hello.sh world')).toBe('Hello, world\n')
    expect(await run('bash hello.sh test')).toBe('Hello, test\n')
  })
  it('arrays and strings', async () => {
    const { run } = await sh()
    expect(await run('a=(x y z); echo ${a[1]} ${#a[@]} ${a[@]}')).toBe('y 3 x y z\n')
    expect(await run('s=hello.txt; echo ${s%.txt} ${s#he} ${#s} ${s^^}')).toBe('hello llo.txt 9 HELLO.TXT\n')
    expect(await run('echo ${u:-default}')).toBe('default\n')
    expect(await run('s=abcdef; echo ${s:2:3} ${s/c/X}')).toBe('cde abXdef\n')
    expect(await run('declare -A m; m[k]=v; echo ${m[k]}')).toBe('v\n')
    expect(await run('for x in "${a[@]}"; do :; done; echo ok')).toBe('ok\n')
  })
  it('read and here-string', async () => {
    const { run } = await sh()
    expect(await run('read a b <<< "one two"; echo $b $a')).toBe('two one\n')
    expect(await run('echo "x y" | { read a b; echo $b; }')).toBe('y\n')
  })
  it('aliases and environment', async () => {
    const { run } = await sh({ '/home/learner/a': 'x' })
    expect(await run('ll a')).toMatch(/^-rw-r--r--/)
    await run("alias hi='echo hello'")
    expect(await run('hi')).toBe('hello\n')
    await run('export FOO=bar')
    expect(await run('env | grep FOO')).toBe('FOO=bar\n')
    expect(await run('type cd')).toBe('cd is a shell builtin\n')
  })
})

describe('system', () => {
  it('sudo, apt, which', async () => {
    const s = await createShell()
    s.io = { readLine: async () => 'pw', clear() {}, edit: async () => null }
    const run = async (l: string) => (await s.run(l)).chunks.map(c => c.s).join('').replace(/[[0-9;]*[mK]/g, '')
    expect(await run('tree')).toContain('not found')
    expect(await run('apt install tree')).toContain('Permission denied')
    expect(await run('sudo apt install -y tree')).toContain('Setting up tree')
    expect(await run('which tree')).toBe('/usr/bin/tree\n')
    expect(await run('tree')).toContain('directories')
    expect(await run('whoami')).toBe('learner\n')
    expect(await run('sudo whoami')).toBe('root\n')
  })
  it('processes and jobs', async () => {
    const { run } = await sh()
    expect(await run('sleep 100 &')).toMatch(/\[1\] \d+/)
    expect(await run('jobs')).toContain('Running')
    expect(await run('kill %1')).toBe('[1]+  Terminated              sleep 100 &\n')
    expect(await run('jobs')).toBe('')
    expect(await run('ps')).toContain('bash')
  })
  it('PS1', async () => {
    const { s } = await sh()
    expect(s.prompt().replace(/\x1b\[[0-9;]*m/g, '')).toBe('learner@linux:~$ ')
  })
  it('gcc + make', async () => {
    const s = await createShell({ '/home/learner/p/hello.c': '#include <stdio.h>\nint main(){printf("hi\\n");return 0;}\n', '/home/learner/p/Makefile': 'all: hello\nhello: hello.c\n\tgcc -o hello hello.c\n' })
    s.io = { readLine: async () => 'pw', clear() {}, edit: async () => null }
    const run = async (l: string) => (await s.run(l)).chunks.map(c => c.s).join('').replace(/[[0-9;]*[mK]/g, '')
    await run('sudo apt install build-essential')
    await run('cd p')
    expect(await run('make')).toContain('gcc -o hello hello.c')
    expect(await run('./hello')).toBe('hi\n')
  })
})

describe('terminal I/O as a class', () => {
  it('readLine works when io is a class instance (methods on the prototype)', async () => {
    class Io { async readLine() { return "pw" } clear() {} async edit() { return null } }
    const s = await createShell({}, new Io())
    const r = await s.run('sudo whoami')
    expect(r.chunks.map(c => c.s).join('')).toContain('root')
  })
})

describe('ls and a trailing slash', () => {
  it('lists what a link points to; without the slash shows the link', async () => {
    const { run } = await sh()
    expect(await run('ls -l /bin')).toContain('/bin -> usr/bin')
    expect(await run('ls -l /bin/')).not.toContain('->  usr/bin\n')
    expect(await run('ls -l /bin/')).toContain('total')
    expect(await run('ls -ld /etc/hostname/')).toContain('Not a directory')
  })
})

describe('awk cannot reach the page', () => {
  it('refuses JavaScript and still calculates', async () => {
    const { run } = await sh()
    for (const bad of ['eval("1+1")', 'fetch("/x")', 'alert(1)', '"a".constructor', 'Function("return 1")()'])
      expect(await run(`echo 1 | awk '{print ${bad}}'`), bad).toContain('could not evaluate')
    expect(await run("echo '2 3' | awk '{print $1 * $2 + 1.5, toupper(\"ok.x\")}'")).toBe('7.5 OK.X\n')
  })
})
