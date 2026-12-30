'use client';
import { useEffect, useState, useCallback } from 'react';
import Shell, { Msg } from '../../components/Shell';
import { supabase } from '../../lib/supabase';

const ROLES = ['admin'];
const STATUS = [['new', 'New'], ['contacted', 'Contacted'], ['placed', 'Placed'], ['closed', 'Closed']];
const LABEL = Object.fromEntries(STATUS);
const PILL = { new: 'unpaid', contacted: 'partial', placed: 'completed', closed: '' };
const AGE = { under18: 'Under 18', '18-25': '18 to 25', '26-40': '26 to 40', over40: 'Over 40' };
const EMPTY = { new: 'No new registrations. They appear here as soon as someone sends the form on the website.', contacted: 'Nobody is waiting for a level or a group.', placed: 'Nobody has been placed yet.', closed: 'No closed registrations.', all: 'No registrations yet.' };

// 0912345678, 00218 91..., +218 91... -> 21891... (what a WhatsApp link needs)
export function waNumber(phone) {
  let n = String(phone || '').replace(/\D/g, '');
  if (n.startsWith('00')) n = n.slice(2);
  else if (/^09\d{8}$/.test(n)) n = `218${n.slice(1)}`;
  else if (/^9\d{8}$/.test(n)) n = `218${n}`;
  else if (/^21809\d{8}$/.test(n)) n = `218${n.slice(4)}`;
  return n.length >= 10 && !n.startsWith('0') ? n : null;
}

// Italian comes as a local course (LYD) or an international course with a native Italian teacher (USD)
const KIND = { en: { local: 'local course', foreign: 'international course' }, ar: { local: 'الدورة المحلية', foreign: 'الدورة الدولية' } };
const kindOf = (r, l) => (r.language === 'it' && r.teacher_type ? `${l === 'ar' ? '، ' : ', '}${KIND[l][r.teacher_type]}` : '');
const LANGUAGE = { en: { en: 'English', it: 'Italian' }, ar: { en: 'الإنجليزية', it: 'الإيطالية' } };
const course = (r, l = 'en') => (r.courses ? r.courses[`cat_${l}`] || r.courses.name : LANGUAGE[l][r.language || 'en']) + kindOf(r, l);
function what(r) {
  if (r.kind === 'group') return `${LANGUAGE.en[r.language || 'en']} in a group${kindOf(r, 'en')}`;
  if (r.kind === 'interest') return `Interest in ${course(r)}`;
  if (r.kind === 'advice') return 'Not sure, wants advice';
  return course(r);
}
function next(r, levels) {
  if (r.status === 'closed') return 'Closed. Nothing left to do.';
  if (r.status === 'placed') return r.placed_at_level ? `Placed in ${levelName(levels, r.placed_at_level)}.` : 'Placed.';
  if (r.placed_at_level) return `The teacher set ${levelName(levels, r.placed_at_level)}. Press Placed when the student joins a group.`;
  if (r.kind === 'group') return 'A teacher checks the level, then you place the student.';
  if (r.kind === 'interest') return 'Tell the student when the first group starts.';
  if (r.kind === 'advice') return r.advice_way === 'check' ? 'Wants a free level check on WhatsApp.' : 'Wants us to call or write and suggest a course.';
  return 'Confirm the fee and the start date.';
}
// 'A1.2' is only how the level is stored. Everybody sees its name: Beginner 2 (A1)
const levelName = (levels, code) => levels.find((l) => l.code === code)?.name || code;
const needsLevel = (r) => r.kind === 'group' || (r.kind === 'course' && (r.courses?.slug === 'one-to-one' || r.language === 'it'));

function message(r) {
  const minor = r.age_group === 'under18', to = minor ? r.guardian_name : r.full_name, c = course(r, r.lang);
  if (r.lang === 'ar') {
    const about = minor ? ` باسم ${r.full_name}` : '';
    const rest = r.kind === 'group' ? `متى يناسبك أن يحدد المعلّم المستوى مجانًا في ${LANGUAGE.ar[r.language || 'en']}؟` : r.kind === 'interest' ? `سجّلنا الاهتمام بدورة ${c}، وسنخبرك بموعد أول مجموعة.` : r.kind === 'advice' ? 'أخبرنا بهدفك من الدورة، وسنقترح ما يناسبك.' : `نودّ تأكيد الرسوم وموعد البدء لدورة ${c}.`;
    return `مرحبًا ${to}، معك SkillBridge International. وصلنا التسجيل${about}، ورقمه ${r.ref}. ${rest}`;
  }
  const about = minor ? ` for ${r.full_name}` : '';
  const rest = r.kind === 'group' ? `When is a good time for a teacher to do the free ${LANGUAGE.en[r.language || 'en']} level check?` : r.kind === 'interest' ? `We noted the interest in ${c} and will tell you when the first group starts.` : r.kind === 'advice' ? 'Tell us your goal, and we will suggest the right course.' : `We would like to confirm the fee and the start date for ${c}.`;
  return `Hello ${to}, this is SkillBridge International. We received the registration${about}, number ${r.ref}. ${rest}`;
}

function Card({ r, levels, reload }) {
  const [level, setLevel] = useState(r.placed_at_level || '');
  const [note, setNote] = useState(r.staff_note || '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const minor = r.age_group === 'under18';
  const wa = waNumber(minor ? r.guardian_phone : r.phone);
  const dirty = level !== (r.placed_at_level || '') || note !== (r.staff_note || '');
  const save = async (patch, text) => {
    setBusy(true); setMsg(null);
    const { data, error } = await supabase.from('registrations')
      .update({ placed_at_level: level || null, staff_note: note.trim() || null, updated_at: new Date().toISOString(), ...patch }).eq('id', r.id).select('id');
    setBusy(false);
    if (error || !data?.length) return setMsg({ type: 'err', text: error ? error.message : 'Not saved. Reload the page and try again.' });
    setMsg({ type: 'ok', text });
    window.dispatchEvent(new Event('sb:refresh'));
    reload();
  };
  const setStatus = (s) => {
    if (s === r.status) return;
    if (s === 'placed' && needsLevel(r) && !level) return setMsg({ type: 'err', text: 'Choose the level the teacher set, then press Placed.' });
    save({ status: s }, `Moved to ${LABEL[s]}.`);
  };
  return (
    <article className="card reg">
      <div className="reghead">
        <div><h2 dir="auto">{r.full_name}</h2><p>{what(r)}</p></div>
        <span className={`pill ${PILL[r.status]}`}>{LABEL[r.status]}</span>
      </div>
      <p className="muted">{next(r, levels)}</p>
      <dl>
        <div><dt>{minor ? 'Student phone' : 'Phone'}</dt><dd><a href={`tel:${r.phone.replace(/[^\d+]/g, '')}`}>{r.phone}</a></dd></div>
        {minor && <div><dt>Parent or guardian</dt><dd><span dir="auto">{r.guardian_name}</span><br /><a href={`tel:${r.guardian_phone.replace(/[^\d+]/g, '')}`}>{r.guardian_phone}</a></dd></div>}
        {r.email && <div><dt>Email</dt><dd><a href={`mailto:${r.email}`}>{r.email}</a></dd></div>}
        <div><dt>Age</dt><dd>{AGE[r.age_group]}</dd></div>
        <div><dt>Language</dt><dd>{r.lang === 'ar' ? 'Arabic' : 'English'}</dd></div>
        <div><dt>Received</dt><dd>{new Date(r.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}<br /><small className="muted">{r.ref}</small></dd></div>
      </dl>
      <div className="regact">
        {wa ? <a className="wabtn" href={`https://wa.me/${wa}?text=${encodeURIComponent(message(r))}`} target="_blank" rel="noreferrer">{minor ? 'WhatsApp the guardian' : 'Write on WhatsApp'}</a>
          : <span className="muted">This number does not work in a WhatsApp link. Please call it.</span>}
        <div className="regst" role="group" aria-label="Status">
          {STATUS.map(([k, v]) => <button key={k} type="button" disabled={busy} aria-pressed={r.status === k} onClick={() => setStatus(k)}>{v}</button>)}
        </div>
      </div>
      <div className="regedit">
        {(needsLevel(r) || r.kind === 'interest' || r.kind === 'advice') && <label>Level set by the teacher
          <select value={level} onChange={(e) => setLevel(e.target.value)}><option value="">Not set yet</option>{levels.filter((l) => l.language === (r.language || 'en') || r.kind === 'advice').map((l) => <option key={l.language + l.code} value={l.code}>{l.name}</option>)}</select></label>}
        <label className="grow">Internal note<input dir="auto" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="Only staff see this" /></label>
        <button type="button" className={dirty ? '' : 'ghost'} disabled={busy || !dirty} onClick={() => save({}, 'Saved.')}>Save</button>
      </div>
      <Msg msg={msg} />
    </article>
  );
}

function Inner() {
  const [rows, setRows] = useState(null);
  const [levels, setLevels] = useState([]);
  const [tab, setTab] = useState('new');
  const [q, setQ] = useState('');
  const [err, setErr] = useState(null);
  const load = useCallback(async () => {
    const [r, c] = await Promise.all([
      supabase.from('registrations').select('*, courses(name,cat_en,cat_ar,slug,cefr)').order('created_at', { ascending: false }).limit(1000),
      supabase.from('courses').select('cefr,sort,language,course_sublevels(n,name_en)').gt('sub_levels', 0).order('sort'),
    ]);
    if (r.error) { setErr({ type: 'err', text: r.error.message }); return setRows([]); }
    setErr(null); setRows(r.data || []);
    setLevels((c.data || []).flatMap((x) => [...(x.course_sublevels || [])].sort((a, b) => a.n - b.n).map((s) => ({ language: x.language || 'en', code: `${x.cefr}.${s.n}`, name: `${s.name_en} (${x.cefr})` }))));
  }, []);
  useEffect(() => { load(); }, [load]);
  if (!rows) return <div className="card muted">Loading…</div>;
  const n = (s) => rows.filter((r) => r.status === s).length;
  const open = rows.filter((r) => r.status !== 'closed');
  const groups = open.reduce((m, r) => { const k = r.placed_at_level ? `${LANGUAGE.en[r.language || 'en']}, ${levelName(levels, r.placed_at_level)}${kindOf(r, 'en')}` : what(r); m[k] = (m[k] || 0) + 1; return m; }, {});
  const find = q.trim().toLowerCase(), digits = find.replace(/\D/g, '');
  const shown = rows.filter((r) => (find ? [r.full_name, r.guardian_name, r.email, r.ref].some((v) => String(v || '').toLowerCase().includes(find)) || (digits.length > 3 && [r.phone, r.guardian_phone].some((v) => String(v || '').replace(/\D/g, '').includes(digits))) : tab === 'all' || r.status === tab));
  return (
    <>
      <Msg msg={err} />
      {open.length > 0 && <div className="card" style={{ marginBottom: 16 }}>
        <h2>Open registrations: {open.length}</h2>
        <div className="chips">{Object.entries(groups).sort((a, b) => b[1] - a[1]).map(([k, v]) => <span className="chip" key={k}>{k}: <b>{v}</b></span>)}</div>
      </div>}
      <div className="regbar">
        <div className="tabs">
          {[...STATUS, ['all', 'All']].map(([k, v]) => <button key={k} type="button" className={!find && tab === k ? 'on' : ''} onClick={() => { setTab(k); setQ(''); }}>{v} ({k === 'all' ? rows.length : n(k)})</button>)}
        </div>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone or number" aria-label="Search registrations" />
      </div>
      <div className="stack">
        {shown.length === 0 && <div className="card muted">{find ? 'Nothing found.' : EMPTY[tab]}</div>}
        {shown.map((r) => <Card key={r.id + (r.updated_at || '')} r={r} levels={levels} reload={load} />)}
      </div>
    </>
  );
}

export default function Registrations() {
  return <Shell title="Registrations" subtitle="Students who sent the form on the website" roles={ROLES}><Inner /></Shell>;
}
