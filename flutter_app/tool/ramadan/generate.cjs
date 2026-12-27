// Children's Ramadan: the course for ages 6-12, 15 days before Ramadan and its
// 30 days. Moved here from the Ilm o Amal app on 27 December 2026.
// Sources beside this file: the author's handbooks (*.md), and what the app adds
// to them, the Urdu and the games (*.cjs). quran.json has the Arabic (Uthmani) and
// Jalandhari's Urdu of the ayat quoted.
// Out: assets/data/courses/ramadan-kids.json.
//   node tool/ramadan/generate.cjs
const fs = require('fs');
const path = require('path');
const dir = __dirname;
const quran = require('./quran.json');
const pick = (k) => Object.fromEntries(Object.entries(quran).map(([r, v]) => [r, v[k]]));
const uth = pick('ar'), jal = pick('ur');
const fail = (m) => { throw new Error(m); };

const bare = (s) => s.normalize('NFKD').replace(/[ٰۤۥۦ]/g, '').replace(/[\u064B-\u065F\u0610-\u061A\u06D6-\u06ED\u0640\u0654\u0655]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/[^\u0621-\u064A ]/g, ' ').replace(/ا/g, '').replace(/ى/g, 'ي').replace(/ +/g, ' ').trim();
const wordsOf = (ref) => uth[ref].split(' ').filter((w) => /[\u0621-\u064A\u0671]/.test(w));

/** '18:110', '97:1-5', or a part of one āyah: { ref, words | ar, en, ur }. */
function verse(v) {
  if (typeof v === 'string') {
    const m = /^(\d+):(\d+)(?:-(\d+))?$/.exec(v) || fail('verse ' + v);
    const refs = [];
    for (let a = +m[2]; a <= +(m[3] || m[2]); a++) refs.push(`${m[1]}:${a}`);
    for (const r of refs) if (!uth[r] || !jal[r] ) fail('no text for ' + r);
    return { ref: v, ar: refs.map((r) => uth[r]).join(' '), ur: refs.map((r) => jal[r]).join('۔ ') };
  }
  const all = wordsOf(v.ref);
  let from, to;
  if (v.words) [from, to] = v.words;
  else {
    const want = bare(v.ar).split(' '), have = all.map(bare);
    from = have.findIndex((_, i) => want.every((w, j) => have[i + j] === w)) + 1;
    to = from + want.length - 1;
    if (!from) fail(`excerpt not in ${v.ref}: ${want.join(' ')} | ${have.join(' ')}`);
  }
  if (!jal[v.ref].includes(v.ur)) fail(`Urdu excerpt is not Jalandhari's: ${v.ref}`);
  return { ref: v.ref, part: true, ar: all.slice(from - 1, to).join(' '), en: v.en, ur: v.ur };
}

/** Moves the right option (always written first) to a steady other place. */
let seed = 4;
function place(opts) {
  const a = (seed = (seed * 5 + 3) % 17) % opts.length;
  const rest = opts.slice(1);
  rest.splice(a, 0, opts[0]);
  return { opts: rest, a };
}

function game(g) {
  if (!g) return undefined;
  if (g.t === 'story') {
    const p = place(g.opts);
    return { t: 'story', text: g.text, a: p.a, opts: p.opts.map(([en, ur, e2, u2]) => ({ o: [en, ur], r: [e2, u2] })) };
  }
  if (g.t === 'sort') return { t: 'sort', items: g.items.map(([en, ur, yes]) => ({ o: [en, ur], yes })) };
  return g;
}

/**
 * The children's handbooks: a page with the story, two questions and a duʿā,
 * then a page with the day's challenge. The English is the book's, word for
 * word; [add] has the Urdu (see children_prep.cjs) and the game.
 */
function children(prefix, file, add) {
  const lines = fs.readFileSync(path.join(dir, file), 'utf8').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const pages = {}, values = {}, right = {};
  for (let i = 0, page; i < lines.length; i++) {
    const m = /^(?:PRE-)?RAMADAN DAY (\d+)/.exec(lines[i]);
    if (m) (pages[+m[1]] ??= []).push((page = []));
    else if (/^LOOKING BACK/.test(lines[i])) page = undefined;
    else page?.push(lines[i]);
    // The answers at the end: number, story, two letters, value.
    if (/^\d+$/.test(lines[i]) && /^[ABC]$/.test(lines[i + 2] || '') && /^[ABC]$/.test(lines[i + 3] || '')) {
      right[+lines[i]] = [lines[i + 2], lines[i + 3]].map((c) => 'ABC'.indexOf(c));
      values[+lines[i]] = lines[i + 4];
    }
  }
  return Object.entries(add).map(([k, a]) => {
    const n = +k, at = `${file} day ${n}`, [learn, go] = pages[n] || fail(at);
    const ur = { s: [] };
    for (const l of a.ur.trim().split('\n')) {
      const m = /^([tvhsmw12dcxrnk]): (.+)$/.exec(l) || fail(`${at}: ${l}`);
      if (m[1] === 's') ur.s.push(m[2]); else if (ur[m[1]]) fail(`${at}: two ${m[1]}`); else ur[m[1]] = m[2];
    }
    const after = (page, label) => { const i = page.findIndex((l) => l.startsWith(label)); return i < 0 ? fail(`${at}: no ${label}`) : page[i].slice(label.length).trim() || page[i + 1]; };
    const pair = (en, key) => [en || fail(`${at}: no English ${key}`), ur[key] || fail(`${at}: no Urdu ${key}`)];
    const refs = after(learn, 'Story references:');
    const tale = learn.slice(learn.indexOf('The story') + 1, learn.findIndex((l) => l.startsWith('Story references:')));
    if (tale.length !== ur.s.length) fail(`${at}: ${tale.length} paragraphs, Urdu ${ur.s.length}`);
    const ask = learn.indexOf('Think and choose') + 1;
    const quiz = [0, 1].map((i) => {
      const [q, ...o] = learn.slice(ask + i * 4, ask + i * 4 + 4), [qu, ...ou] = ur[i + 1].split(' / ');
      if (o.length !== 3 || ou.length !== 3 || !o.every((x, j) => x.startsWith('ABC'[j] + '. '))) fail(`${at}: question ${i + 1}`);
      const opts = o.map((x, j) => [x.slice(3), ou[j]]);
      const p = place([opts[right[n][i]], ...opts.filter((_, j) => j !== right[n][i])]);
      return { q: [q, qu], opts: p.opts, a: p.a };
    });
    const how = go.indexOf('My goodness challenge') + 1;
    // Under the prayers: the day's own question, then lines to write on, a note.
    const tail = go.slice(go.findIndex((l) => l.endsWith('Isha')) + 1).filter((l) => !/^(One small thing|One goodness habit|My seven-day|□|Remember: your|No late-night)/.test(l));
    const tonight = go.find((l) => /^(Before Maghrib|Remember all the remaining|If Ramadan (continues|ended))/.test(l));
    if (tail.length !== 2 || !tonight !== !ur.k) fail(`${at}: ${JSON.stringify(tail)} ${tonight}`);
    const d = {
      id: prefix + String(n).padStart(2, '0'), n, title: pair(learn[0], 't'), source: pair(values[n], 'v'), icon: a.icon, hook: pair(learn[1], 'h'), ask: pair(tail[0], 'r'),
      tale: { title: pair(learn[0], 't'), ref: [refs, urduRefs(refs)], items: tale.map((p, i) => [p, ur.s[i]]) },
      focus: [['Good message: ', 'In Imaan & Akhlaq’s world: '].map((l) => l + after(learn, l)), [`اچھا پیغام: ${pair('-', 'm')[1]}`, `ایمان اور اخلاق کی دنیا میں: ${pair('-', 'w')[1]}`]],
      quiz, game: game(a.game), ch: pair(go[how], 'c'),
      // The app has no seven-day row to point to.
      how: pair(go[how + 1].replace(' Use the seven-day follow-up row on your journey page.', ''), 'x'), care: pair(tail[1], 'n'),
    };
    if (tonight) d.tonight = pair(tonight, 'k');
    if (a.dua) {
      const i = learn.indexOf('Words to remember') + 1 || fail(`${at}: no words to remember`);
      const en = learn[i + 1].replace(/ \([^()]*\)$/, '');
      d.dua = typeof a.dua.ref !== 'string' ? { ref: a.dua.ref, ar: learn[i], en, ur: a.dua.ur } : { ...verse(a.dua.ar ? { ...a.dua, en } : a.dua.ref), en };
    } else d.pray = pair(after(learn, 'My own du‘a'), 'd');
    return d;
  });
}
const urduRefs = (s) => {
  const names = { 'Sahih al-Bukhari': 'صحیح بخاری', 'Sunan Abi Dawud': 'سنن ابی داؤد', 'Jami‘ at-Tirmidhi': 'جامع ترمذی', 'Sunan Ibn Majah': 'سنن ابن ماجہ', 'Qur’an': 'قرآن' };
  for (const [en, ur] of Object.entries(names)) s = s.replaceAll(en, ur);
  s = s.replaceAll(', hadith ', ' ').replaceAll(';', '،');
  return /[A-Za-z]/.test(s) ? fail('reference: ' + s) : s;
};

const out = {
  source: 'Children’s Ramadan handbooks (24 Dec 2026): 15 days before Ramadan and 30 days of Ramadan. The English is the author’s; games and Urdu were written for the app. Urdu ayat: Jalandhari.',
  prep: children('kpre', 'children_pre_ramadan_15.md', require('./children_prep.cjs')),
  ramadan: children('kram', 'children_ramadan_30.md', require('./children_ramadan.cjs')),
};
const file = path.join(dir, '../../assets/data/courses/ramadan-kids.json');
fs.writeFileSync(file, JSON.stringify(out));
console.log(`${out.prep.length} + ${out.ramadan.length} days, ${Math.round(fs.statSync(file).size / 1024)} KB`);
