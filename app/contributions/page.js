'use client';
import { useEffect, useState, useCallback } from 'react';
import Shell, { Msg } from '../../components/Shell';
import { supabase } from '../../lib/supabase';

const ROLES = ['admin'];
const STATUSES = ['Received', 'Under Review', 'Revision Requested', 'Approved', 'Rejected', 'Published'];
const PILL = { Received: 'active', 'Under Review': 'active', 'Revision Requested': 'unpaid', Approved: 'completed', Rejected: 'unpaid', Published: 'completed' };
const CREDITS = ['', 'Contributing Author', 'Featured Educator'];
const AI = { none: 'No AI used', language: 'AI for language checks only', ideas: 'AI for ideas or drafting', other: 'Other AI use' };

function Card({ c, reload }) {
  const [d, setD] = useState({
    status: c.status, reviewer_comments: c.reviewer_comments || '', revision_requested: c.revision_requested || '',
    final_approval: c.final_approval, credit_type: c.credit_type || '', book_section: c.book_section || '', publication_date: c.publication_date || '',
  });
  const [open, setOpen] = useState(false);
  const [photo, setPhoto] = useState(null);
  const [msg, setMsg] = useState(null);
  const set = (k) => (e) => setD({ ...d, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const showPhoto = async () => {
    const { data, error } = await supabase.storage.from('contributor-photos').createSignedUrl(c.photo_path, 600);
    if (error) return setMsg({ type: 'err', text: error.message });
    setPhoto(data.signedUrl);
  };
  const det = c.details || {};
  const short = det.form === 'short';
  const openFile = async () => {
    const { data, error } = await supabase.storage.from('contributor-files').createSignedUrl(det.file_path, 600);
    if (error) return setMsg({ type: 'err', text: error.message });
    window.open(data.signedUrl, '_blank', 'noopener');
  };
  const save = async () => {
    if (d.status === 'Revision Requested' && !d.revision_requested.trim()) return setMsg({ type: 'err', text: 'Write what the contributor should revise.' });
    if (d.status === 'Published' && !d.final_approval) return setMsg({ type: 'err', text: 'Tick final approval before marking it published.' });
    const { error } = await supabase.from('book_contributions').update({
      ...d, credit_type: d.credit_type || null, publication_date: d.publication_date || null, updated_at: new Date().toISOString(),
    }).eq('id', c.id);
    if (error) return setMsg({ type: 'err', text: error.message });
    setMsg({ type: 'ok', text: 'Saved.' });
    reload();
  };
  return (
    <div className="card">
      <Msg msg={msg} />
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0 }}>{c.submission_code} · {c.title}</h3>
        <span className={`pill ${PILL[c.status]}`}>{c.status}</span>
      </div>
      <div className="muted">
        <b>{c.publication_name || c.full_name}</b>{c.publication_name && c.publication_name !== c.full_name ? ` (${c.full_name})` : ''}
        {short
          ? <> · {det.field}{c.organisation ? `, ${c.organisation}` : ''} · Book {(det.books || []).join(', ')} · {c.category} · credit: {det.credit === 'name_photo' ? 'name with photo' : 'name only'}</>
          : <> · {c.position}{c.organisation ? `, ${c.organisation}` : ''} · {[c.city, c.country].filter(Boolean).join(', ')}{c.years_experience ? ` · ${c.years_experience} years` : ''}</>}
      </div>
      <div className="muted">{[c.email, c.phone].filter(Boolean).join(' · ')} · received {new Date(c.created_at).toLocaleDateString()} · {c.word_count} words{short ? '' : <> · {c.category} · {c.ai_use ? AI[c.ai_use] : 'AI use not stated'}{c.ai_use_details ? `: ${c.ai_use_details}` : ''}</>}</div>
      <div className="chips" style={{ marginTop: 6 }}><span className="chip">Topic: <b>{c.topic}</b></span><span className="chip">{short ? 'Consent to publish given' : 'All 6 consents given'} ({c.consent_version})</span></div>
      {c.bio && <><p style={{ margin: '10px 0 2px' }}><b>Biography</b></p>
      <p style={{ whiteSpace: 'pre-wrap', margin: 0 }} dir="auto">{c.bio}</p></>}
      {c.context && <><p style={{ margin: '10px 0 2px' }}><b>Teaching context</b></p><p style={{ whiteSpace: 'pre-wrap', margin: 0 }} dir="auto">{c.context}</p></>}
      <p style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {c.body && <button className="ghost" onClick={() => setOpen(!open)}>{open ? 'Hide the text' : 'Read the contribution'}</button>}
        {det.file_path && <button className="ghost" onClick={openFile}>Open the attached file</button>}
        {c.photo_path && !photo && <button className="ghost" onClick={showPhoto}>Show photo</button>}
      </p>
      {photo && <img src={photo} alt="" style={{ maxWidth: 180, borderRadius: 8 }} />}
      {open && <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7, padding: 14, border: '1px solid var(--line, #ddd)', borderRadius: 8 }} dir="auto">{c.body}</div>}
      <div className="grid2" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 10, marginTop: 10 }}>
        <label>Editorial status<select value={d.status} onChange={set('status')}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label>Publication credit<select value={d.credit_type} onChange={set('credit_type')}>{CREDITS.map((s) => <option key={s} value={s}>{s || '—'}</option>)}</select></label>
        <label>Assigned book section<input value={d.book_section} onChange={set('book_section')} placeholder="e.g. Week 2 · after Session 4" /></label>
        <label>Publication date<input type="date" value={d.publication_date} onChange={set('publication_date')} /></label>
      </div>
      <label>Reviewer comments (internal)<textarea rows={2} dir="auto" value={d.reviewer_comments} onChange={set('reviewer_comments')} /></label>
      <label>Revision requested (what to tell the contributor)<textarea rows={2} dir="auto" value={d.revision_requested} onChange={set('revision_requested')} /></label>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={d.final_approval} onChange={set('final_approval')} style={{ width: 'auto' }} /> Final approval: the contributor has approved the edited text</label>
      <p><button onClick={save}>Save</button></p>
    </div>
  );
}

function csv(rows) {
  const cols = [['submission_code', 'Submission ID'], ['created_at', 'Date received'], ['full_name', 'Contributor name'], ['publication_name', 'Name for publication'], ['email', 'Email'], ['country', 'Country'], ['position', 'Position'], ['title', 'Contribution title'], ['category', 'Category'], ['word_count', 'Word count'], ['status', 'Editorial status'], ['reviewer_comments', 'Reviewer comments'], ['revision_requested', 'Revision requested'], ['final_approval', 'Final approval'], ['credit_type', 'Publication credit'], ['book_section', 'Assigned book section'], ['publication_date', 'Publication date']];
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [cols.map((x) => q(x[1])).join(',')].concat(rows.map((r) => cols.map((x) => q(x[0] === 'created_at' ? r[x[0]].slice(0, 10) : x[0] === 'final_approval' ? (r[x[0]] ? 'Yes' : 'No') : r[x[0]])).join(',')));
  const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `book-contributions-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
}

function Inner() {
  const [rows, setRows] = useState([]);
  const [f, setF] = useState('open');
  const load = useCallback(async () => {
    const { data } = await supabase.from('book_contributions').select('*').order('created_at', { ascending: false });
    setRows(data || []);
  }, []);
  useEffect(() => { load(); }, [load]);
  const n = (st) => rows.filter((r) => r.status === st).length;
  const cats = rows.reduce((m, r) => { m[r.category] = (m[r.category] || 0) + 1; return m; }, {});
  const shown = rows.filter((r) => f === 'all' || (f === 'open' ? ['Received', 'Under Review'].includes(r.status) : r.status === f));
  return (
    <>
      <div className="card">
        <div className="chips">
          <span className="chip">Submissions: <b>{rows.length}</b></span>
          {STATUSES.map((s) => <span className="chip" key={s}>{s}: <b>{n(s)}</b></span>)}
        </div>
        {Object.keys(cats).length > 0 && <div className="chips" style={{ marginTop: 6 }}>{Object.entries(cats).map(([k, v]) => <span className="chip" key={k}>{k}: <b>{v}</b></span>)}</div>}
        <p className="muted" style={{ margin: '8px 0 0' }}>Public form: <a href="https://www.skillbridge-int.com/contribute.html" target="_blank" rel="noreferrer">skillbridge-int.com/contribute.html</a> · <button className="ghost" onClick={() => csv(rows)} disabled={!rows.length}>Download all as CSV (for Google Sheets)</button></p>
      </div>
      <div className="tabs">
        {[['open', `To review (${n('Received') + n('Under Review')})`], ['Revision Requested', `Revision requested (${n('Revision Requested')})`], ['Approved', `Approved (${n('Approved')})`], ['Published', `Published (${n('Published')})`], ['Rejected', `Rejected (${n('Rejected')})`], ['all', 'All']].map(([k, l]) => <button key={k} className={f === k ? 'on' : ''} onClick={() => setF(k)}>{l}</button>)}
      </div>
      <div className="stack">
        {shown.length === 0 && <div className="card muted">Nothing here yet. Contributions appear as soon as teachers send the form.</div>}
        {shown.map((c) => <Card key={c.id + c.updated_at} c={c} reload={load} />)}
      </div>
    </>
  );
}

export default function Contributions() {
  return (
    <Shell title="Book contributions" subtitle="Teach Beyond the Classroom · Voices from the Online Classroom" roles={ROLES}>
      <Inner />
    </Shell>
  );
}
