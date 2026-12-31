'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Shell, { Msg, useAuth } from '../../components/Shell';
import { supabase } from '../../lib/supabase';
import { RUBRIC, LEVELS, levelName, band, chance, estimate, guessing } from '../../lib/leveltest';
import { waNumber } from '../registrations/page';

const ROLES = ['admin', 'teacher'];
const SITE = 'https://www.skillbridge-int.com/';
const when = (d) => (d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
const SKILL = { language: 'Grammar and vocabulary', reading: 'Reading', listening: 'Listening' };
const words = (t) => (String(t || '').trim().match(/\S+/g) || []).length;
const err = (e) => ({ type: 'err', text: e?.message === 'not_allowed' ? 'Only an admin or a teacher chosen by the admin can open the level tests.' : e?.message || 'Not saved. Check your internet and try again.' });

function skills(a, item) {
  const z = a.answers.map((x) => ({ k: item[x.id].k, options: item[x.id].options.length, right: x.pick === item[x.id].key, dk: x.pick < 0 }));
  const ab = estimate(z), gs = guessing(z);
  return Object.keys(SKILL).map((s) => {
    let r = 0, n = 0, x = 0;
    a.answers.forEach((q) => { const i = item[q.id]; if (i.skill !== s) return; n += 1; r += q.pick === i.key ? 1 : 0; x += chance(ab, i.k, i.options.length, gs); });
    const d = n ? (r - x) / n : 0;
    return { s, r, n, v: d > 0.15 ? 1 : d < -0.15 ? -1 : 0 };
  });
}

function message(a, item) {
  const ar = a.lang === 'ar', s = a.answers.length ? skills(a, item) : [];
  const N = ar ? { language: 'القواعد والمفردات', reading: 'القراءة', listening: 'الاستماع' } : { language: 'grammar and vocabulary', reading: 'reading', listening: 'listening' };
  const j = (v) => s.filter((x) => x.v === v).map((x) => N[x.s]).join(ar ? ' و' : ' and ');
  const good = j(1), low = j(-1);
  if (a.final > 10) return ar ? `مرحبًا ${a.full_name}، شكرًا لإجرائك اختبار المستوى في SkillBridge. مستواك أعلى من دوراتنا الجماعية الحالية، وسنقترح عليك ما يناسبك.` : `Hello ${a.full_name}, thank you for taking the SkillBridge level test. Your level is above our current group courses, and we will suggest what suits you.`;
  return ar ? `مرحبًا ${a.full_name}، شكرًا لإجرائك اختبار المستوى في SkillBridge. نقطة البداية المناسبة لك هي ${levelName(a.final, 'ar')}.${good ? ` أقوى جوانبك: ${good}.` : ''}${low ? ` ما يحتاج إلى تدريب أكثر: ${low}.` : ''} سنرسل إليك المجموعة المتاحة وموعد البدء. هذه النتيجة لاختيار الدورة، وليست شهادة.`
    : `Hello ${a.full_name}, thank you for taking the SkillBridge level test. The right place for you to start is ${levelName(a.final)}.${good ? ` Your strongest area: ${good}.` : ''}${low ? ` What needs more practice: ${low}.` : ''} We will send you the open group and its start date. This result is for choosing your course. It is not a certificate.`;
}

const LevelSelect = ({ value, onChange, none, id }) => (
  <select id={id} value={value || ''} onChange={(e) => onChange(Number(e.target.value) || null)}><option value="">{none}</option>{[...LEVELS, 'Above our courses'].map((n, i) => <option key={n} value={i + 1}>{n}</option>)}</select>
);

function Recording({ path }) {
  const [src, setSrc] = useState(null), [bad, setBad] = useState(false);
  useEffect(() => { let on = true; supabase.storage.from('level-test').createSignedUrl(path, 3600).then(({ data, error }) => { if (!on) return; if (error || !data) setBad(true); else setSrc(data.signedUrl); }); return () => { on = false; }; }, [path]);
  if (bad) return <p className="muted">This recording could not be opened. Reload the page.</p>;
  return src ? <audio controls preload="metadata" src={src} /> : <p className="muted">Loading…</p>;
}

function One({ a, bank, item, admin, back, reload }) {
  const [marks, setMarks] = useState(a.marks || {});
  const [pick, setPick] = useState(a.final || null);
  const [touched, setTouched] = useState(!!a.final);
  const [note, setNote] = useState(a.note || '');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const b = band(a.start || 1), T = bank.tasks[b], wa = admin ? waNumber(a.phone) : null;
  const need = [...RUBRIC.write.map((_, i) => `w${i}`), ...(a.later && !Object.keys(marks).some((k) => k[0] === 's') ? [] : RUBRIC.speak.map((_, i) => `s${i}`))];
  const vals = Object.values(marks), mean = vals.length ? vals.reduce((t, x) => t + x, 0) / vals.length : 0;
  const step = vals.length < RUBRIC.write.length ? 0 : mean <= -0.5 ? -1 : mean >= 0.6 ? 1 : 0;
  const advice = Math.max(1, Math.min(11, (a.start || 1) + step)), chosen = touched ? pick : advice;
  const run = async (fn, args, text) => { setBusy(true); setMsg(null); const { error } = await supabase.rpc(fn, args); setBusy(false); if (error) { setMsg(err(error)); return false; } setMsg({ type: 'ok', text }); window.dispatchEvent(new Event('sb:refresh')); return true; };
  const save = async () => {
    if (need.some((k) => marks[k] === undefined)) return setMsg({ type: 'err', text: 'Mark every line of the writing and speaking first.' });
    if (!chosen) return setMsg({ type: 'err', text: 'Choose the starting point.' });
    if (await run('lt_save', { p_id: a.id, p: { final: chosen, marks, note } }, 'The result is saved.')) { setTouched(true); setPick(chosen); reload(); }
    return undefined;
  };
  const remove = async () => {
    setBusy(true); setMsg(null);
    const { data } = await supabase.storage.from('level-test').list(a.id);
    if (data?.length) { const x = await supabase.storage.from('level-test').remove(data.map((f) => `${a.id}/${f.name}`)); if (x.error) { setBusy(false); return setMsg(err(x.error)); } }
    setBusy(false);
    if (await run('lt_remove', { p_id: a.id }, 'Deleted.')) { reload(); back(); }
    return undefined;
  };
  const crit = (k, set) => set.map((c, i) => (
    <div className="lt-cr" key={c.name}><p><b>{c.name}:</b> {c[b]}</p>
      <div className="regst" role="group" aria-label={c.name}>{['Below', 'Right', 'Above'].map((s, v) => <button key={s} type="button" aria-pressed={marks[k + i] === v - 1} onClick={() => setMarks({ ...marks, [k + i]: v - 1 })}>{s}</button>)}</div></div>
  ));
  const text = a.status === 'done' && a.final ? message(a, item) : null;
  return (
    <div className="stack lt">
      <div><button type="button" className="ghost" onClick={back}>All tests</button></div>
      <div className="card">
        <h2 dir="auto" style={{ fontSize: 22 }}>{a.full_name}</h2>
        <p className="muted" style={{ margin: 0 }}>{when(a.finished_at || a.created_at)}, {a.ref}{a.phone ? <>, <a href={`tel:${a.phone.replace(/[^\d+]/g, '')}`} dir="ltr">{a.phone}</a></> : null}{a.reg ? `, registration ${a.reg.ref}` : ''}</p>
        {a.reg?.age_group === 'under18' && <p style={{ margin: '6px 0 0' }}>Under 18.{admin && a.reg.guardian_name ? ` Parent or guardian: ${a.reg.guardian_name}, ${a.reg.guardian_phone}` : ''}</p>}
        {a.status === 'open' && <p style={{ margin: '10px 0 0' }}>This test is not finished. The student has answered {a.answers.length} of 40 questions.</p>}
        {a.zero && <p style={{ margin: '10px 0 0' }}>The student said they are starting from zero, so there is nothing to check. Starting point: <b>Beginner 1</b>.</p>}
      </div>
      {a.start && !a.zero && <div className="card">
        <label htmlFor="trial">For the trial with current students: where does the class teacher place this student? Choose before you read the result.</label>
        <LevelSelect id="trial" value={a.trial} none="Not a current student" onChange={async (v) => { if (await run('lt_save', { p_id: a.id, p: { trial: v } }, 'Saved.')) reload(); }} />
      </div>}
      {a.start && !a.zero && <div className="card">
        <h2>Questions</h2><p style={{ margin: 0 }}>The questions suggest starting at</p><p className="big">{levelName(a.start)}</p>
        <table><thead><tr><th>Skill</th><th>Correct</th><th /></tr></thead><tbody>{skills(a, item).map((s) => <tr key={s.s}><td>{SKILL[s.s]}</td><td>{s.r} of {s.n}</td><td>{!s.n ? '' : s.v > 0 ? 'Above what this level needs' : s.v < 0 ? 'Needs practice' : 'Right for this level'}</td></tr>)}</tbody></table>
        <details><summary>All answers</summary><table><tbody>{a.answers.map((q) => { const i = item[q.id], ok = q.pick === i.key; return <tr key={q.id}><td>{LEVELS[i.k - 1]}</td><td>{i.stem.replace('___', '_____')}<br /><b>{q.pick < 0 ? 'I don’t know' : i.options[q.pick]}</b></td><td>{ok ? 'Correct' : `Correct answer: ${i.options[i.key]}`}</td></tr>; })}</tbody></table></details>
      </div>}
      {a.start > 1 && a.status !== 'open' && <>
        <div className="card"><h2>Writing</h2><p className="lt-ask">{T.write.prompt}</p><div className="lt-paper" dir="auto">{a.writing || 'The student wrote nothing.'}</div><p className="muted">{words(a.writing)} words. The task asks for {T.write.min} to {T.write.max}.</p>
          <p style={{ margin: '14px 0 8px' }}>Compare with what we expect from a student who starts at <b>{levelName(Math.min(10, a.start))}</b>.</p>{crit('w', RUBRIC.write)}</div>
        <div className="card"><h2>Speaking</h2>{a.later && <p>The student could not record all the answers. Do this part on WhatsApp with these questions, then mark it.</p>}
          {T.speak.map((p, n) => { const v = a.voice.find((x) => x.n === n); return <div key={p} style={{ marginBottom: 14 }}><p className="lt-ask">{n + 1}. {p}</p>{v ? <Recording path={v.path} /> : <p className="muted" style={{ margin: 0 }}>No recording</p>}</div>; })}
          {crit('s', RUBRIC.speak)}</div>
        <div className="card"><h2>Starting point</h2><p style={{ margin: 0 }}>{step < 0 ? 'Your marks suggest one sub-level lower:' : step > 0 ? 'Your marks suggest one sub-level higher:' : 'Your marks agree with the questions:'}</p><p className="big">{levelName(advice)}</p>
          <div className="regedit" style={{ marginTop: 12 }}><label htmlFor="final">Result<LevelSelect id="final" value={chosen} none="Choose" onChange={(v) => { setTouched(true); setPick(v); }} /></label>
            <label className="grow">Note for the team (optional)<input dir="auto" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></label><button type="button" disabled={busy} onClick={save}>Confirm the result</button></div></div>
      </>}
      <Msg msg={msg} />
      {text && <div className="card"><h2>Message for the student</h2><div className="lt-paper" dir={a.lang === 'ar' ? 'rtl' : 'ltr'}>{text}</div>
        {admin ? (wa ? <a className="wabtn" href={`https://wa.me/${wa}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a> : <span className="muted">This number does not work in a WhatsApp link. Please call the student.</span>) : <span className="muted">SkillBridge sends this message to the student.</span>}</div>}
      {admin && <div>{sure ? <span style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}><b>Delete this test, the writing and the recordings? This cannot be undone.</b><button type="button" className="danger" disabled={busy} onClick={remove}>Delete</button><button type="button" className="ghost" onClick={() => setSure(false)}>Keep</button></span> : <button type="button" className="ghost" onClick={() => setSure(true)}>Delete this test</button>}</div>}
    </div>
  );
}

function Questions({ bank, back }) {
  const Q = ({ i }) => <div className="lt-q"><div><small>{i.id}, {i.what}</small>{i.stem.replace('___', '_____')}</div><div>{i.options.map((o, n) => <span key={o}>{n ? ' / ' : ''}{n === i.key ? <u>{o}</u> : o}</span>)}</div></div>;
  return (
    <div className="stack lt"><div><button type="button" className="ghost" onClick={back}>All tests</button></div>
      <p style={{ margin: 0 }}>{bank.items.length} questions, 13 for each sub-level. The correct answer is underlined. Please don’t share them.</p>
      {LEVELS.map((n, x) => <div className="card" key={n}><h2>{n}</h2>{bank.items.filter((i) => i.k === x + 1 && !i.text_id).map((i) => <Q key={i.id} i={i} />)}
        {bank.texts.filter((t) => t.k === x + 1).map((t) => <div key={t.id}><p className="lt-ask">{SKILL[t.skill]}: {t.title}</p>{t.audio && <audio controls preload="none" src={SITE + t.audio} />}<div className="lt-paper">{t.script ? t.script.map((l) => (t.script.length > 1 ? `${l[0] === 'f' ? 'Woman' : 'Man'}: ` : '') + l[1]).join('\n') : t.body}</div>{bank.items.filter((i) => i.text_id === t.id).map((i) => <Q key={i.id} i={i} />)}</div>)}</div>)}
    </div>
  );
}

function Setup() {
  const [s, setS] = useState(null), [msg, setMsg] = useState(null), [copied, setCopied] = useState(false);
  const load = useCallback(async () => { const { data, error } = await supabase.rpc('lt_setup'); if (error) setMsg(err(error)); else setS(data); }, []);
  useEffect(() => { load(); }, [load]);
  if (!s) return <Msg msg={msg} />;
  const link = `${SITE}level-test.html${s.mode === 'invite' ? `?k=${s.code}` : ''}`;
  return (
    <div className="card"><h2>Private link for students</h2><p className="lt-link" dir="ltr">{link}</p>
      <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch (e) { setMsg({ type: 'err', text: 'Copying is blocked here. Press and hold the link to copy it.' }); } }}>{copied ? 'Copied' : 'Copy the link'}</button>
      <details style={{ marginTop: 10 }}><summary>Teachers who can check tests</summary>
        <p className="muted" style={{ margin: '0 0 6px' }}>They see the tests and the recordings, but not the phone numbers.</p>
        {s.teachers.length === 0 && <p>No teacher has a login yet.</p>}
        {s.teachers.map((t) => <label className="lt-check" key={t.id}><input type="checkbox" checked={t.on} onChange={async (e) => { const on = e.target.checked; setS({ ...s, teachers: s.teachers.map((x) => (x.id === t.id ? { ...x, on } : x)) }); const { error } = await supabase.rpc('lt_set_marker', { p_profile: t.id, p_on: on }); if (error) setMsg(err(error)); load(); }} />{t.name || 'Teacher without a name'}</label>)}</details><Msg msg={msg} /></div>
  );
}

function Inner() {
  const me = useAuth(), admin = me.role === 'admin';
  const [rows, setRows] = useState(null), [bank, setBank] = useState(null), [msg, setMsg] = useState(null), [view, setView] = useState(null), [tab, setTab] = useState('new');
  const load = useCallback(async () => { const { data, error } = await supabase.rpc('lt_list'); if (error) { setMsg(err(error)); setRows((r) => r || []); } else { setMsg(null); setRows(data); } }, []);
  useEffect(() => { load(); supabase.rpc('lt_bank').then(({ data, error }) => { if (error) setMsg(err(error)); else setBank(data); }); }, [load]);
  const item = useMemo(() => Object.fromEntries((bank?.items || []).map((i) => [i.id, i])), [bank]);
  const go = (v) => { setView(v); window.scrollTo(0, 0); };
  if (msg && !bank) return <Msg msg={msg} />;
  if (!rows || !bank) return <div className="card muted">Loading…</div>;
  if (view === 'questions') return <Questions bank={bank} back={() => go(null)} />;
  const a = rows.find((x) => x.id === view);
  if (a) return <One key={a.id} a={a} bank={bank} item={item} admin={admin} back={() => go(null)} reload={load} />;
  const TABS = [['new', 'To check'], ['done', 'Checked'], ...(admin ? [['open', 'Not finished']] : [])], shown = rows.filter((x) => x.status === tab);
  const t = rows.filter((x) => x.trial && x.start), f = (x) => x.final || x.start, same = t.filter((x) => f(x) === x.trial).length, near = t.filter((x) => Math.abs(f(x) - x.trial) <= 1).length;
  return (
    <div className="stack lt"><Msg msg={msg} />{admin && <Setup />}
      {t.length > 0 && <div className="card"><h2>Trial with current students</h2><p style={{ margin: 0 }}>{t.length} compared with the class teacher’s opinion: {same} at the same sub-level, {near} at most one sub-level apart. Before opening the test to everyone, aim for 9 out of 10 at most one sub-level apart.</p></div>}
      <div className="regbar" style={{ marginBottom: -16 }}><div className="tabs">{TABS.map(([k, v]) => <button key={k} type="button" className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{v} ({rows.filter((x) => x.status === k).length})</button>)}</div><button type="button" className="ghost" style={{ marginBottom: 16 }} onClick={() => go('questions')}>Read all the questions</button></div>
      <div className="card">{shown.length === 0 ? <span className="muted">{tab === 'new' ? 'Nothing to check. Finished tests appear here.' : tab === 'done' ? 'No checked tests yet.' : 'No unfinished tests.'}</span>
        : shown.map((x) => <button type="button" className="lt-row" key={x.id} onClick={() => go(x.id)}><b dir="auto">{x.full_name}</b><span className="d muted">{when(x.finished_at || x.created_at)}</span><span className="d">{x.status === 'done' ? levelName(x.final) : ''}</span><span className={`pill ${x.status === 'done' ? 'completed' : x.status === 'new' ? 'unpaid' : ''}`}>{x.status === 'done' ? 'Checked' : x.status === 'new' ? 'To check' : 'Not finished'}</span></button>)}</div>
    </div>
  );
}

export default function LevelTests() {
  return <Shell title="Level tests" subtitle="Check the writing and speaking, then confirm the starting point" roles={ROLES}><Inner /></Shell>;
}
