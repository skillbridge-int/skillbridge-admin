'use client';
import { useEffect, useState, useCallback } from 'react';
import Shell, { Msg } from '../../components/Shell';
import { supabase, nextId } from '../../lib/supabase';

const ROLES = ['admin'];
const TABS = ['Courses', 'Teachers', 'Management', 'Classes', 'Books', 'Site settings'];
const SETTING_LABELS = {
  tagline: 'Tagline', about_en: 'About (English)', about_ar: 'About (Arabic)', contact_phone: 'Phone', whatsapp: 'WhatsApp number (with country code)', contact_email: 'Email',
  address_en: 'Address (English)', address_ar: 'Address (Arabic)', bank_name: 'Bank name', bank_account_name: 'Bank account name', bank_account_number: 'Bank account / IBAN',
  wallet_name: 'E-wallet name', wallet_number: 'E-wallet number', payment_note_en: 'Payment note (English)', payment_note_ar: 'Payment note (Arabic)',
  rate_usd: 'Exchange rate: LYD for 1 USD (needed to confirm USD orders)', rate_eur: 'Exchange rate: LYD for 1 EUR (needed to confirm EUR orders)',
  delivery_fee: 'Delivery fee (LYD)', delivery_note_en: 'Delivery note (English)', delivery_note_ar: 'Delivery note (Arabic)',
};

async function uploadTo(bucket, folder, file, max) {
  if (file.size > max) throw new Error(`File is larger than ${Math.round(max / 1048576)} MB.`);
  const path = `${folder}/${crypto.randomUUID()}-${file.name.replace(/[^A-Za-z0-9._-]+/g, '_')}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file);
  if (error) throw new Error(error.message);
  return path;
}

function Field({ label, value, onChange, type = 'text', area, dir }) {
  return <label style={{ display: 'grid', gap: 4 }}>{label}{area ? <textarea dir={dir} rows={2} value={value ?? ''} onChange={(e) => onChange(e.target.value)} /> : <input dir={dir} type={type} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />}</label>;
}
function Check({ label, value, onChange }) {
  return <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" style={{ width: 'auto' }} checked={!!value} onChange={(e) => onChange(e.target.checked)} />{label}</label>;
}

function Inner() {
  const [tab, setTab] = useState('Courses');
  const [rows, setRows] = useState([]);
  const [draft, setDraft] = useState({});
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [meta, setMeta] = useState({});

  const table = { Courses: 'courses', Teachers: 'teachers', 'Management': 'team_members', Classes: 'classes', Books: 'books' }[tab];
  const load = useCallback(async () => {
    if (tab === 'Site settings') {
      const { data } = await supabase.from('site_settings').select('key,value'); const m = {}; (data || []).forEach((r) => { m[r.key] = r.value; }); setDraft(m); return;
    }
    const { data } = await supabase.from(table).select(tab === 'Courses' ? '*, course_sublevels(*)' : '*').order('id'); setRows(data || []);
    if (tab === 'Classes') {
      const [c, t] = await Promise.all([supabase.from('courses').select('id,teacher_type'), supabase.from('teachers').select('id,teacher_type')]);
      const m = { courses: {}, teachers: {} }; (c.data || []).forEach((x) => { m.courses[x.id] = x.teacher_type; }); (t.data || []).forEach((x) => { m.teachers[x.id] = x.teacher_type; }); setMeta(m);
    }
  }, [tab, table]);
  useEffect(() => { setMsg(null); setDraft({}); load(); }, [load]);

  const set = (id, k, v) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, [k]: v, _dirty: true } : r)));
  const save = async (r, cols) => {
    setBusy(true); setMsg(null);
    const patch = {}; cols.forEach((c) => { patch[c] = r[c] === '' ? null : r[c]; });
    const { error } = await supabase.from(table).update(patch).eq('id', r.id);
    setBusy(false);
    if (error) return setMsg({ type: 'err', text: error.message });
    setMsg({ type: 'ok', text: 'Saved.' }); load();
  };
  const setSub = (r, n, k, v) => set(r.id, 'course_sublevels', r.course_sublevels.map((x) => (x.n === n ? { ...x, [k]: v } : x)));
  const saveCourse = async (r, cols) => {
    if ((r.course_sublevels || []).some((x) => ['name_en', 'name_ar', 'life_en', 'life_ar', 'work_en', 'work_ar'].some((k) => !String(x[k] || '').trim()))) return setMsg({ type: 'err', text: 'Fill in every box of the sub-levels, in both languages.' });
    if (r.course_sublevels?.length) {
      setBusy(true); const { error } = await supabase.from('course_sublevels').upsert(r.course_sublevels); setBusy(false);
      if (error) return setMsg({ type: 'err', text: error.message });
    }
    return save(r, cols);
  };
  const pic = async (r, col, bucket, max, file) => {
    if (!file) return;
    try { const p = await uploadTo(bucket, table, file, max); set(r.id, col, p); } catch (e) { setMsg({ type: 'err', text: e.message }); }
  };

  const saveSettings = async () => {
    setBusy(true);
    const up = Object.keys(SETTING_LABELS).map((k) => ({ key: k, value: draft[k] ?? '' }));
    const { error } = await supabase.from('site_settings').upsert(up);
    setBusy(false); setMsg(error ? { type: 'err', text: error.message } : { type: 'ok', text: 'Saved. The website shows it now.' });
  };

  const addBook = async () => {
    const id = nextId('BK', rows.map((r) => r.id));
    const { error } = await supabase.from('books').insert({ id, title_en: 'New book', has_physical: true, price_physical: 0, published: false });
    if (error) return setMsg({ type: 'err', text: error.message });
    load();
  };
  const delBook = async (r) => {
    if (!confirm(`Delete "${r.title_en}"?`)) return;
    const { error } = await supabase.from('books').delete().eq('id', r.id);
    if (error) return setMsg({ type: 'err', text: 'Cannot delete a book that has orders. Untick Show on website instead.' });
    load();
  };

  const addCourse = async () => {
    const id = nextId('CRS', rows.map((r) => r.id));
    const { error } = await supabase.from('courses').insert({ id, name: 'New course', total_price: 0, total_sessions: 12, session_minutes: 60, published: false, show_price: false, teacher_type: 'local', web_currency: 'LYD' });
    if (error) return setMsg({ type: 'err', text: error.message });
    setMsg({ type: 'ok', text: `${id} added at the bottom of the list. Fill it in and press Save.` }); load();
  };
  const [nc, setNc] = useState({ course_id: '', teacher_id: '', start_date: '', name: '' });
  const [opts, setOpts] = useState({ courses: [], teachers: [] });
  useEffect(() => { if (tab !== 'Classes') return; (async () => {
    const [c, t] = await Promise.all([supabase.from('courses').select('id,name,teacher_type').order('id'), supabase.from('teachers').select('id,name,teacher_type').order('name')]);
    setOpts({ courses: c.data || [], teachers: t.data || [] });
  })(); }, [tab, rows.length]);
  const addClass = async () => {
    if (!nc.course_id || !nc.teacher_id) return setMsg({ type: 'err', text: 'Choose the course and the teacher first.' });
    const id = nextId('CLS', rows.filter((r) => String(r.id).startsWith('CLS-')).map((r) => r.id));
    const c = opts.courses.find((x) => x.id === nc.course_id);
    const name = nc.name.trim() || `${c ? c.name : 'Class'} · ${nc.start_date || 'new'}`;
    const { error } = await supabase.from('classes').insert({ id, name, course_id: nc.course_id, teacher_id: nc.teacher_id, start_date: nc.start_date || null, status: 'active', open_for_enrollment: true });
    if (error) return setMsg({ type: 'err', text: error.message });
    setNc({ course_id: '', teacher_id: '', start_date: '', name: '' });
    setMsg({ type: 'ok', text: `Class ${id} added. It is open for enrolment.` }); load();
  };

  const addMember = async () => {
    const id = nextId('TM', rows.map((r) => r.id));
    const { error } = await supabase.from('team_members').insert({ id, name: 'New member', sort: rows.length + 1, published: false });
    if (error) return setMsg({ type: 'err', text: error.message });
    load();
  };
  const delMember = async (r) => {
    if (!confirm(`Delete "${r.name}"?`)) return;
    const { error } = await supabase.from('team_members').delete().eq('id', r.id);
    if (error) return setMsg({ type: 'err', text: error.message });
    load();
  };

  const body = () => {
    if (tab === 'Site settings') return (
      <div className="card" style={{ display: 'grid', gap: 12, maxWidth: 560 }}>
        <p className="muted" style={{ margin: 0 }}>These texts appear on the public website. Bank and wallet details are shown to customers at checkout.</p>
        {Object.entries(SETTING_LABELS).map(([k, l]) => <Field key={k} label={l} value={draft[k]} onChange={(v) => setDraft({ ...draft, [k]: v })} area={/about|note/.test(k)} />)}
        <button disabled={busy} onClick={saveSettings}>Save settings</button>
      </div>);
    const form = tab === 'Classes' ? (
      <div className="card" style={{ display: 'grid', gap: 10 }}>
        <b>Add a new class</b>
        <label style={{ display: 'grid', gap: 4 }}>Course<select value={nc.course_id} onChange={(e) => setNc({ ...nc, course_id: e.target.value })}><option value="">Choose…</option>{opts.courses.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.teacher_type})</option>)}</select></label>
        <label style={{ display: 'grid', gap: 4 }}>Teacher<select value={nc.teacher_id} onChange={(e) => setNc({ ...nc, teacher_id: e.target.value })}><option value="">Choose…</option>{opts.teachers.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.teacher_type})</option>)}</select></label>
        {(() => { const c = opts.courses.find((x) => x.id === nc.course_id), t = opts.teachers.find((x) => x.id === nc.teacher_id); return c && t && c.teacher_type !== t.teacher_type ? <p style={{ margin: 0, color: '#b42318' }}>The course is for {c.teacher_type} teachers but this teacher is {t.teacher_type}. The class would be hidden on the website. Change the course's “Taught by” first.</p> : null; })()}
        <Field label="Start date" type="date" value={nc.start_date} onChange={(v) => setNc({ ...nc, start_date: v })} />
        <Field label="Class name (optional — made automatically if empty)" value={nc.name} onChange={(v) => setNc({ ...nc, name: v })} />
        <button disabled={busy} onClick={addClass}>+ Add class</button>
      </div>) : null;
    const list = rows.map((r) => (
      <div className="card" key={r.id} style={{ display: 'grid', gap: 10 }}>
        <b>{r.id} · {r.name || r.title_en}</b>
        {tab === 'Courses' && <>
          <Check label="Show on website" value={r.published} onChange={(v) => set(r.id, 'published', v)} />
          <Field label="Course name (English, as used in the system)" value={r.name} onChange={(v) => set(r.id, 'name', v)} />
          <Field label="Level (English), e.g. B1" value={r.level} onChange={(v) => set(r.id, 'level', v)} />
          <label style={{ display: 'grid', gap: 4 }}>Course type (decides what the student report says)
            <select value={r.course_type || 'level'} onChange={(e) => set(r.id, 'course_type', e.target.value)}>
              <option value="level">Level course (grammar, reading, writing… a level is awarded)</option>
              <option value="conversation">Conversation course (no level awarded)</option></select></label>
          <Field label="Course price in LYD (what students pay in the system)" type="number" value={r.total_price} onChange={(v) => set(r.id, 'total_price', v === '' ? 0 : Number(v))} />
          <Field label="Number of sessions" type="number" value={r.total_sessions} onChange={(v) => set(r.id, 'total_sessions', v === '' ? 1 : Number(v))} />
          <Field label="Minutes per session" type="number" value={r.session_minutes} onChange={(v) => set(r.id, 'session_minutes', v === '' ? 60 : Number(v))} />
          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 10, display: 'grid', gap: 8 }}>
            <label style={{ display: 'grid', gap: 4 }}>Taught by
              <select value={r.teacher_type || 'local'} onChange={(e) => { const f = e.target.value === 'foreign'; set(r.id, 'teacher_type', e.target.value); set(r.id, 'web_currency', f ? (r.web_currency === 'EUR' ? 'EUR' : 'USD') : 'LYD'); }}>
                <option value="local">Local teachers (priced in LYD)</option><option value="foreign">Foreign teachers (priced in USD or EUR)</option></select></label>
            {r.teacher_type === 'foreign' && <label style={{ display: 'grid', gap: 4 }}>Website currency
              <select value={r.web_currency || 'USD'} onChange={(e) => set(r.id, 'web_currency', e.target.value)}><option>USD</option><option>EUR</option></select></label>}
            <Field label={`Website price (${r.web_currency || 'LYD'}) — leave empty to use the course price in LYD (${r.total_price ?? '—'})`} type="number" value={r.web_price} onChange={(v) => set(r.id, 'web_price', v)} />

            <Check label={r.show_price ? 'The price is shown on the website' : 'The price is hidden: visitors see “Fee on request”'} value={r.show_price} onChange={(v) => set(r.id, 'show_price', v)} />
          </div>
          <div style={{ borderTop: '1px solid var(--line)', paddingTop: 10, display: 'grid', gap: 8 }}>
            <b>Courses page on the website</b>
            <label style={{ display: 'grid', gap: 4 }}>Registration
              <select value={r.enrol_state || 'open'} onChange={(e) => set(r.id, 'enrol_state', e.target.value)}>
                <option value="open">Open: students can register</option><option value="soon">Opening soon: only collects names</option><option value="closed">Closed: not on the website</option></select></label>
            <Field label="Name on the website (English)" value={r.cat_en} onChange={(v) => set(r.id, 'cat_en', v)} />
            <Field dir="rtl" label="Name on the website (Arabic)" value={r.cat_ar} onChange={(v) => set(r.id, 'cat_ar', v)} />
            <Field label="Description on the website (English)" value={r.cat_text_en} onChange={(v) => set(r.id, 'cat_text_en', v)} area />
            <Field dir="rtl" label="Description on the website (Arabic)" value={r.cat_text_ar} onChange={(v) => set(r.id, 'cat_text_ar', v)} area />
            {!r.sub_levels && <>
              <label style={{ display: 'grid', gap: 4 }}>Language<select value={r.language || 'en'} onChange={(e) => set(r.id, 'language', e.target.value)}><option value="en">English</option><option value="it">Italian</option></select></label>
              <label style={{ display: 'grid', gap: 4 }}>For<select value={r.audience || 'adult'} onChange={(e) => set(r.id, 'audience', e.target.value)}><option value="adult">Adults</option><option value="child">Children</option></select></label>
              <label style={{ display: 'grid', gap: 4 }}>Taught as<select value={r.format || 'group'} onChange={(e) => set(r.id, 'format', e.target.value)}><option value="group">Group</option><option value="one">One to one</option></select></label></>}
            {r.outcomes_from && <p className="muted">The sub-level names and outcomes are the same as {r.outcomes_from}. Edit them there.</p>}
            {[...(r.course_sublevels || [])].sort((a, b) => a.n - b.n).map((x) => (
              <details key={x.n}><summary style={{ cursor: 'pointer', padding: '8px 0', fontWeight: 600 }}>{x.name_en}: what students will be able to do</summary>
                <div style={{ display: 'grid', gap: 8, padding: '4px 0 10px' }}>
                  <Field label="Name (English)" value={x.name_en} onChange={(v) => setSub(r, x.n, 'name_en', v)} />
                  <Field dir="rtl" label="Name (Arabic)" value={x.name_ar} onChange={(v) => setSub(r, x.n, 'name_ar', v)} />
                  <Field label="In daily life (English)" value={x.life_en} onChange={(v) => setSub(r, x.n, 'life_en', v)} area />
                  <Field dir="rtl" label="In daily life (Arabic)" value={x.life_ar} onChange={(v) => setSub(r, x.n, 'life_ar', v)} area />
                  <Field label="At work (English)" value={x.work_en} onChange={(v) => setSub(r, x.n, 'work_en', v)} area />
                  <Field dir="rtl" label="At work (Arabic)" value={x.work_ar} onChange={(v) => setSub(r, x.n, 'work_ar', v)} area />
                </div></details>))}
          </div>
          <Field dir="rtl" label="Title (Arabic), used on certificates" value={r.title_ar} onChange={(v) => set(r.id, 'title_ar', v)} />
          <Field dir="rtl" label="Level (Arabic)" value={r.level_ar} onChange={(v) => set(r.id, 'level_ar', v)} />
          <Field label="Summary (English)" value={r.summary_en} onChange={(v) => set(r.id, 'summary_en', v)} area />
          <Field dir="rtl" label="Summary (Arabic)" value={r.summary_ar} onChange={(v) => set(r.id, 'summary_ar', v)} area />
          <label>Picture (max 5 MB)<input type="file" accept="image/*" onChange={(e) => pic(r, 'image_path', 'site-media', 5242880, e.target.files[0])} /></label>
          <button disabled={busy} onClick={() => saveCourse(r, ['enrol_state', 'cat_en', 'cat_ar', 'cat_text_en', 'cat_text_ar', 'language', 'audience', 'format', 'name', 'level', 'course_type', 'total_price', 'total_sessions', 'session_minutes', 'published', 'show_price', 'web_price', 'web_currency', 'teacher_type', 'title_ar', 'level_ar', 'summary_en', 'summary_ar', 'image_path'])}>Save</button></>}
        {tab === 'Teachers' && <>
          <Check label="Show on website" value={r.published} onChange={(v) => set(r.id, 'published', v)} />
          <Field dir="rtl" label="Name (Arabic)" value={r.name_ar} onChange={(v) => set(r.id, 'name_ar', v)} />
          <Field dir="rtl" label="Specialty (Arabic)" value={r.specialty_ar} onChange={(v) => set(r.id, 'specialty_ar', v)} />
          <Field label="Short bio (English)" value={r.bio_en} onChange={(v) => set(r.id, 'bio_en', v)} area />
          <Field dir="rtl" label="Short bio (Arabic)" value={r.bio_ar} onChange={(v) => set(r.id, 'bio_ar', v)} area />
          <label>Photo (max 5 MB)<input type="file" accept="image/*" onChange={(e) => pic(r, 'photo_path', 'site-media', 5242880, e.target.files[0])} /></label>
          <label style={{ display: 'grid', gap: 4 }}>Teacher type
            <select value={r.teacher_type || 'local'} onChange={(e) => set(r.id, 'teacher_type', e.target.value)}><option value="local">Local</option><option value="foreign">Foreign</option></select></label>
          <button disabled={busy} onClick={() => save(r, ['published', 'teacher_type', 'name_ar', 'specialty_ar', 'bio_en', 'bio_ar', 'photo_path'])}>Save</button></>}
        {tab === 'Management' && <>
          <Check label="Show on website" value={r.published} onChange={(v) => set(r.id, 'published', v)} />
          <Field label="Name (English)" value={r.name} onChange={(v) => set(r.id, 'name', v)} />
          <Field dir="rtl" label="Name (Arabic)" value={r.name_ar} onChange={(v) => set(r.id, 'name_ar', v)} />
          <Field label="Role (English), e.g. Founder and CEO" value={r.role_en} onChange={(v) => set(r.id, 'role_en', v)} />
          <Field dir="rtl" label="Role (Arabic)" value={r.role_ar} onChange={(v) => set(r.id, 'role_ar', v)} />
          <Field label="Short bio (English)" value={r.bio_en} onChange={(v) => set(r.id, 'bio_en', v)} area />
          <Field dir="rtl" label="Short bio (Arabic)" value={r.bio_ar} onChange={(v) => set(r.id, 'bio_ar', v)} area />
          <Field label="Level on the chart (1 = top, 2 = next level, 3 = ...)" type="number" value={r.level ?? 1} onChange={(v) => set(r.id, 'level', v === '' ? 1 : Math.max(1, Number(v)))} />
          <Field label="Order within the level (1 = first)" type="number" value={r.sort} onChange={(v) => set(r.id, 'sort', v === '' ? 0 : Number(v))} />
          <label>Photo (max 5 MB)<input type="file" accept="image/*" onChange={(e) => pic(r, 'photo_path', 'site-media', 5242880, e.target.files[0])} /></label>
          <div style={{ display: 'flex', gap: 8 }}><button disabled={busy} onClick={() => save(r, ['published', 'name', 'name_ar', 'role_en', 'role_ar', 'bio_en', 'bio_ar', 'level', 'sort', 'photo_path'])}>Save</button><button className="danger" onClick={() => delMember(r)}>Delete</button></div></>}
        {tab === 'Classes' && <>
          {(() => {
            const cr = (meta.courses || {})[r.course_id], tc = (meta.teachers || {})[r.teacher_id];
            const started = r.start_date && r.start_date < new Date().toISOString().slice(0, 10);
            const mismatch = cr && tc && cr !== tc;
            const shown = r.status === 'active' && r.open_for_enrollment && !mismatch && (r.late_join || !started);
            return <>
              <p className="muted" style={{ margin: 0 }}>Starts {r.start_date || '—'} · {r.status}{started ? ' · already started' : ''} · <b>{shown ? 'Offered on the website' : 'Not offered on the website'}</b></p>
              {mismatch && <p style={{ margin: 0, color: '#b42318' }}>The teacher is {tc} but the course is for {cr} teachers, so this class is hidden. Change the teacher type or the course.</p>}
            </>;
          })()}
          <Check label="Open for enrollment on website" value={r.open_for_enrollment} onChange={(v) => set(r.id, 'open_for_enrollment', v)} />
          <Check label="Accept late joiners (class already started, still offered on the website)" value={r.late_join} onChange={(v) => set(r.id, 'late_join', v)} />
          <Field label="Seats (empty = unlimited)" type="number" value={r.capacity} onChange={(v) => set(r.id, 'capacity', v === '' ? '' : Number(v))} />
          <button disabled={busy} onClick={() => save(r, ['open_for_enrollment', 'late_join', 'capacity'])}>Save</button></>}
        {tab === 'Books' && <>
          <Check label="Show on website" value={r.published} onChange={(v) => set(r.id, 'published', v)} />
          <Field label="Title (English)" value={r.title_en} onChange={(v) => set(r.id, 'title_en', v)} />
          <Field dir="rtl" label="Title (Arabic)" value={r.title_ar} onChange={(v) => set(r.id, 'title_ar', v)} />
          <Field label="Author" value={r.author} onChange={(v) => set(r.id, 'author', v)} />
          <Field label="Description (English)" value={r.description_en} onChange={(v) => set(r.id, 'description_en', v)} area />
          <Field dir="rtl" label="Description (Arabic)" value={r.description_ar} onChange={(v) => set(r.id, 'description_ar', v)} area />
          <Check label="Sold as PDF" value={r.has_digital} onChange={(v) => set(r.id, 'has_digital', v)} />
          {r.has_digital && <><Field label="PDF price" type="number" value={r.price_digital} onChange={(v) => set(r.id, 'price_digital', v === '' ? '' : Number(v))} />
            <label>PDF file (max 50 MB){r.file_path ? ' · uploaded' : ''}<input type="file" accept="application/pdf" onChange={(e) => pic(r, 'file_path', 'book-files', 52428800, e.target.files[0])} /></label></>}
          <Check label="Sold as printed copy" value={r.has_physical} onChange={(v) => set(r.id, 'has_physical', v)} />
          {r.has_physical && <><Field label="Printed price" type="number" value={r.price_physical} onChange={(v) => set(r.id, 'price_physical', v === '' ? '' : Number(v))} />
            <Field label="Copies in stock (empty = not tracked)" type="number" value={r.stock} onChange={(v) => set(r.id, 'stock', v === '' ? '' : Number(v))} /></>}
          <label>Cover (max 5 MB)<input type="file" accept="image/*" onChange={(e) => pic(r, 'cover_path', 'site-media', 5242880, e.target.files[0])} /></label>
          <div style={{ display: 'flex', gap: 8 }}><button disabled={busy} onClick={() => save(r, ['published', 'title_en', 'title_ar', 'author', 'description_en', 'description_ar', 'has_digital', 'has_physical', 'price_digital', 'price_physical', 'stock', 'file_path', 'cover_path'])}>Save</button><button className="danger" onClick={() => delBook(r)}>Delete</button></div></>}
      </div>));
    return <>{form}{list}</>;
  };
  return (
    <>
      <Msg msg={msg} />
      <div className="card" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{TABS.map((t) => <button key={t} className={t === tab ? '' : 'ghost'} onClick={() => setTab(t)}>{t}</button>)}{tab === 'Courses' && <button className="small" onClick={addCourse}>+ Add course</button>}{tab === 'Books' && <button className="small" onClick={addBook}>+ Add book</button>}{tab === 'Management' && <button className="small" onClick={addMember}>+ Add member</button>}</div>
      {body()}
    </>
  );
}

export default function Catalog() {
  return <Shell title="Website catalog" subtitle="Choose what the public website shows" roles={ROLES}><Inner /></Shell>;
}
