import type { Exam } from '../types'

/** 2-qism sinovi (11–13-boblar): muhit, ishga tushirish fayllari, PATH, taklif satri. */
export const exam2: Exam = {
  id: 'shotts-exam-2',
  title: 'Sinov: muhitni sozlash (11–13-boblar)',
  scenes: [
    {
      title: 'Yangi xodimning ish joyi',
      intro: 'Sizga hisob yozuvi va xizmat skriptlari joylashgan katalog berildi. Muhitni har bir yangi oynada hammasi ishlaydigan qilib sozlang.',
      files: {
        '/home/learner/scripts/deploy': { c: '#!/bin/bash\necho "joylashtirish: $STAGE"\n', x: true },
      },
      steps: [
        { goal: '~/.bashrc ning zaxira nusxasini ~/.bashrc.bak ga oling.', checks: [{ file: '/home/learner/.bashrc.bak', has: 'alias ll=' }], hint: 'cp ~/.bashrc ~/.bashrc.bak', solution: ['cp ~/.bashrc ~/.bashrc.bak'] },
        { goal: '~/.bashrc ga ~/scripts ni PATH ga qoʻshadigan satrni yozing ($ aynan shunday qoladi).', checks: [{ file: '/home/learner/.bashrc', has: 'export PATH=$PATH:$HOME/scripts' }], hint: "echo 'export PATH=$PATH:$HOME/scripts' >> ~/.bashrc", solution: ["echo 'export PATH=$PATH:$HOME/scripts' >> ~/.bashrc"] },
        { goal: 'Shu yerga STAGE=test muhit oʻzgaruvchisini ham yozing (export orqali).', checks: [{ file: '/home/learner/.bashrc', has: 'export STAGE=test' }], hint: "echo 'export STAGE=test' >> ~/.bashrc", solution: ["echo 'export STAGE=test' >> ~/.bashrc"] },
        { goal: "~/.bashrc oxiriga PS1='\\u:\\W> ' taklif satrini yozing.", checks: [{ file: '/home/learner/.bashrc', has: "PS1='\\u:\\W> '" }], hint: "echo \"PS1='\\u:\\W> '\" >> ~/.bashrc", solution: ["echo \"PS1='\\u:\\W> '\" >> ~/.bashrc"] },
        { goal: 'Sozlamalarni joriy oynada qoʻllang va deploy ni shunchaki nomi bilan ishga tushiring.', checks: [{ out: '^joylashtirish: test$' }, { var: 'PS1', eq: '\\u:\\W> ' }], hint: 'source ~/.bashrc; deploy', solution: ['source ~/.bashrc', 'deploy'] },
      ],
    },
  ],
  quiz: [
    { q: 'export X=1 va X=1 ning farqi nimada?', options: ['Farqi yoʻq', 'Oʻzgaruvchini ishga tushirilgan dasturlar koʻradi', 'Oʻzgaruvchi abadiy saqlanadi', 'Oʻzgaruvchi faqat oʻqish uchun boʻladi'], answer: 1, why: 'export oʻzgaruvchini bola jarayonlarning muhitiga joylaydi.' },
    { q: 'Ubuntu da terminalning yangi oynasi qaysi faylni oʻqiydi?', options: ['~/.profile', '~/.bashrc', '/etc/passwd', '~/.bash_history'], answer: 1, why: 'Kirish boʻlmagan interaktiv shell ~/.bashrc ni oʻqiydi.' },
    { q: '~/.bashrc dagi oʻzgarishlarni yangi oynasiz qanday qoʻllash mumkin?', options: ['bash ~/.bashrc', 'source ~/.bashrc', 'chmod +x ~/.bashrc', 'cat ~/.bashrc'], answer: 1, why: 'bash bola shell ishga tushiradi, oʻzgarishlar u bilan birga yoʻqoladi.' },
    { q: 'export PATH=/opt/bin buyrugʻi nimani buzadi?', options: ['Hech narsani', 'Tizim buyruqlari topilmay qoladi', '/opt/bin ni oʻchiradi', 'Parolni tiklaydi'], answer: 1, why: 'PATH butunlay almashtirildi. Toʻgʻrisi: export PATH=$PATH:/opt/bin.' },
    { q: 'Nega joriy katalogdagi oʻz skriptini ./script deb ishga tushiriladi?', options: ['Shunda tezroq', 'Joriy katalog PATH da yoʻq', 'Aks holda huquq yetmaydi', 'Buni vi talab qiladi'], answer: 1, why: 'Nom boʻyicha qidiruv faqat PATH dagi kataloglarda boradi.' },
    { q: 'vi dan saqlamasdan qanday chiqiladi?', options: [':wq', ':q!', 'ZZ', 'Ctrl+C'], answer: 1, why: ':q! oʻzgarishlarni tashlab yuboradi.' },
    { q: 'vi da :%s/a/b/g nima qiladi?', options: ['a ni qidiradi', 'Butun faylda a ni b ga almashtiradi', 'Satrni oʻchiradi', 'Faylni saqlaydi'], answer: 1, why: '% — barcha satrlar, g — barcha uchrashuvlar.' },
    { q: '~/projects/web katalogida \\W nimani koʻrsatadi?', options: ['~/projects/web', 'web', 'learner', '/home'], answer: 1, why: '\\W — faqat joriy katalogning nomi.' },
    { q: 'PS1 da rang kodlarini nega \\[ va \\] bilan oʻraydilar?', options: ['Yorqinlik uchun', 'bash bu belgilar koʻrinmasligini bilishi uchun', 'Bu massiv sintaksisi', 'Ularsiz rang ishlamaydi'], answer: 1, why: 'Aks holda bash satr uzunligini notoʻgʻri hisoblaydi va qatorga oʻtishni buzadi.' },
  ],
}
