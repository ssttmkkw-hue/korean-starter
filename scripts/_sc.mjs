import { schoolLessons } from '../src/data/school.js'
import { schoolJa } from '../src/data/schoolJa.js'
let problems=0
for (const l of schoolLessons) {
  const ja = schoolJa[l.id]
  if (!ja || ja.length!==l.grammar.length) {console.log('JA mismatch', l.id, ja?.length, l.grammar.length); problems++}
  for (const e of l.exercises) {
    if (e.type==='choice') { if(!e.q.includes('___')||e.answer>=e.options.length||!e.why){console.log('bad choice',l.id,e.q);problems++}
      // answer text should make sensible filled sentence; print filled for manual check on new lessons
      if (l.no>=7) console.log(l.no, e.q.replace('___','['+e.options[e.answer]+']'))
    }
    if (e.type==='order') { for (const a of e.answers){ const w=a.split(' ').sort().join('|'), ww=[...e.words].sort().join('|'); if(w!==ww){console.log('order mismatch',l.id,e.zh,a);problems++} } }
    if (e.type==='reveal' && !e.ro) {console.log('no ro',e.ko);problems++}
  }
  for (const d of l.dialogues) for (const x of d.lines) if(!x.ro){console.log('no ro line');problems++}
  console.log(l.no,'vocab',l.vocab.length,'ex',l.exercises.length,'grammar',l.grammar.length)
}
console.log('problems',problems)
