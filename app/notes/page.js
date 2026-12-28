'use client';
import { useEffect, useState, useCallback } from 'react';
import Shell, { Msg, useAuth } from '../../components/Shell';
import { supabase } from '../../lib/supabase';
import { useClassLabels } from '../../lib/labels';
import { fmtDate, fmtTime, openFile, uploadTaskFile } from '../../lib/posts';

const ROLES = ['admin', 'coordinator', 'teacher'];
const blank = { title: '', body: '', for_date: '', link_url: '', file: null };

function Inner() {
  const me = useAuth();
  const L = useClassLabels();
  const [classes, setClasses] = useState([]);
  const [cid, setCid] = useState('');
  const [notes, setNotes] = useState([]);
  const [f, setF] = useState(blank);
  const [fileKey, setFileKey] = useState(0);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [c, n] = await Promise.all([
      supabase.from('classes').select('id,status').eq('status', 'active').order('id'),
      supabase.from('class_notes').select('*').order('created_at', { ascending: false }),
    ]);
    setClasses(c.data || []); setNotes(n.data || []);
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (classes.length === 1) setCid(classes[0].id); }, [classes]);

  const add = async (e) => {
    e.preventDefault(); setMsg(null);
    if (!cid) return setMsg({ type: 'err', text: 'Choose a class first.' });
    setBusy(true);
    try {
      const up = f.file ? await uploadTaskFile(cid, f.file) : {};
      const { error } = await supabase.from('class_notes').insert({ class_id: cid, title: f.title.trim(), body: f.body.trim() || null, for_date: f.for_date || null, link_url: f.link_url.trim() || null, ...up });
      if (error) throw error;
      setF(blank); setFileKey((k) => k + 1);
      setMsg({ type: 'ok', text: 'Lecture notes shared. Students and parents of this class can see them now.' }); load();
    } catch (x) { setMsg({ type: 'err', text: x.message || String(x) }); }
    setBusy(false);
  };
  const del = async (n) => {
    if (!confirm(`Delete "${n.title}"?`)) return;
    if (n.file_path) await supabase.storage.from('task-files').remove([n.file_path]);
    const { error } = await supabase.from('class_notes').delete().eq('id', n.id);
    if (error) return setMsg({ type: 'err', text: error.message });
    load();
  };

  const shown = notes.filter((n) => !cid || n.class_id === cid);
  return (
    <>
      <Msg msg={msg} />
      <form className="card" onSubmit={add}>
        <h2>Share lecture notes</h2>
        <p className="muted" style={{ marginTop: -6 }}>Upload the material for the next class (slides, PDF, worksheet or a link) so students can prepare or review.</p>
        <div className="fields">
          <label>Class<select value={cid} onChange={(e) => setCid(e.target.value)}>
            <option value="">{classes.length > 1 ? 'Choose a class…' : '—'}</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{L(c.id)}</option>)}</select></label>
          <label>Title<input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Unit 3 · Past simple" /></label>
          <label>For the class on (optional)<input type="date" value={f.for_date} onChange={(e) => setF({ ...f, for_date: e.target.value })} /></label>
          <label>Link (optional)<input type="url" placeholder="https://…" value={f.link_url} onChange={(e) => setF({ ...f, link_url: e.target.value })} /></label>
          <label>File (optional, up to 10 MB)<input key={fileKey} type="file" onChange={(e) => setF({ ...f, file: e.target.files[0] || null })} /></label>
        </div>
        <label style={{ marginTop: 10 }}>Notes (optional)<textarea rows={3} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} placeholder="What to read, prepare or bring…" /></label>
        <p><button disabled={busy}>{busy ? 'Sharing…' : 'Share notes'}</button></p>
      </form>

      <div className="tabs" style={{ marginTop: 16 }}>
        <button className={!cid ? 'on' : ''} onClick={() => setCid('')}>All classes</button>
        {classes.map((c) => <button key={c.id} className={cid === c.id ? 'on' : ''} onClick={() => setCid(c.id)}>{L(c.id)}</button>)}
      </div>
      <div className="stack">
        {shown.length === 0 && <div className="card muted">No lecture notes yet{cid ? ' for this class' : ''}.</div>}
        {shown.map((n) => (
          <div className="card" key={n.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0 }}>{n.title}</h3>
              {n.for_date && <span className="pill active">For {fmtDate(n.for_date)}</span>}
            </div>
            <div className="muted">{L(n.class_id)} · {n.author_name} · {fmtTime(n.created_at)}</div>
            {n.body && <p style={{ whiteSpace: 'pre-wrap' }}>{n.body}</p>}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {n.link_url && <a href={n.link_url} target="_blank" rel="noopener noreferrer"><button type="button" className="ghost small">Open link</button></a>}
              {n.file_path && <button type="button" className="small" onClick={() => openFile(n.file_path, n.file_name)}>Download {n.file_name || 'file'}</button>}
              {(n.author_id === me.id || me.role === 'admin') && <button type="button" className="small danger" onClick={() => del(n)}>Delete</button>}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export default function Notes() {
  return (
    <Shell title="Lecture notes" subtitle="Share the material for the next class with your students" roles={ROLES}>
      <Inner />
    </Shell>
  );
}
