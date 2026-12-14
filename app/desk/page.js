'use client';
import { useEffect, useState, useCallback } from 'react';
import Shell, { Msg, useAuth } from '../../components/Shell';
import { supabase } from '../../lib/supabase';
import { useClassLabels } from '../../lib/labels';
import { fmtDate, fmtTime, isOverdue } from '../../lib/posts';
import { KINDS, DESK_STATUS, uploadDeskFile, openDeskFile } from '../../lib/desk';
import { markSeen } from '../../lib/notify';

const ROLES = ['teacher'];
const blank = { kind: 'document', title: '', note: '', link_url: '', class_id: '', request_id: '', file: null };

function Inner() {
  const me = useAuth();
  const L = useClassLabels();
  const [reqs, setReqs] = useState([]);
  const [items, setItems] = useState([]);
  const [classes, setClasses] = useState([]);
  const [f, setF] = useState(blank);
  const [fileKey, setFileKey] = useState(0);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [r, i, c] = await Promise.all([
      supabase.from('desk_requests').select('*').order('created_at', { ascending: false }),
      supabase.from('desk_items').select('*').order('created_at', { ascending: false }),
      supabase.from('classes').select('id,status').eq('status', 'active').order('id'),
    ]);
    setReqs(r.data || []); setItems(i.data || []); setClasses(c.data || []);
  }, []);
  useEffect(() => { load(); }, [load]);
  // Opening the page counts as reading the admin's replies.
  useEffect(() => { const ids = items.filter((x) => x.status !== 'new').map((x) => x.id); if (ids.length) markSeen(me, 'desk_reply', ids); /* eslint-disable-next-line */ }, [items]);

  const sent = new Set(items.filter((x) => x.request_id).map((x) => x.request_id));
  const open = reqs.filter((r) => !r.closed && !sent.has(r.id));

  const send = async (e) => {
    e.preventDefault(); setMsg(null);
    if (!f.file && !f.link_url.trim() && !f.note.trim()) return setMsg({ type: 'err', text: 'Add a file, a link or a note.' });
    setBusy(true);
    try {
      const up = f.file ? await uploadDeskFile(me.teacherId, f.file) : {};
      const { error } = await supabase.from('desk_items').insert({
        teacher_id: me.teacherId, kind: f.kind, title: f.title.trim(), note: f.note.trim() || null, link_url: f.link_url.trim() || null,
        class_id: f.class_id || null, request_id: f.request_id ? Number(f.request_id) : null, ...up,
      });
      if (error) throw error;
      setF(blank); setFileKey((k) => k + 1);
      setMsg({ type: 'ok', text: 'Sent to the administration. You can follow its status below.' }); load();
    } catch (x) { setMsg({ type: 'err', text: x.message || String(x) }); }
    setBusy(false);
  };
  const withdraw = async (x) => {
    if (!confirm(`Withdraw "${x.title}"? You can only do this before the administration receives it.`)) return;
    if (x.file_path) await supabase.storage.from('desk-files').remove([x.file_path]);
    const { error } = await supabase.from('desk_items').delete().eq('id', x.id);
    if (error) return setMsg({ type: 'err', text: error.message });
    load();
  };
  const useFor = (r) => { setF({ ...blank, title: r.title, request_id: String(r.id) }); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  return (
    <>
      <Msg msg={msg} />
      {open.length > 0 && (
        <div className="ackwrap">
          <div className="ackhead"><b>{open.length}</b> request{open.length > 1 ? 's' : ''} from the administration</div>
          {open.map((r) => (
            <div className="ackitem imp" key={r.id}>
              <div className="acktitle">{r.title}</div>
              {r.details && <div className="ackbody">{r.details}</div>}
              <div className="ackfoot">
                <small>{r.due_date ? <span className={isOverdue(r.due_date) ? 'pill unpaid' : 'pill active'}>Due {fmtDate(r.due_date)}</span> : 'No due date'} · asked {fmtDate(r.created_at)}</small>
                <button onClick={() => useFor(r)}>Send it now</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <form className="card" onSubmit={send}>
        <h2>Send to the administration</h2>
        <p className="muted" style={{ marginTop: -6 }}>Files, links or notes. Each one is recorded, and you can follow what happens to it.</p>
        <div className="fields">
          <label>Type<select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>Title<input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Lesson plan, week 3" /></label>
          <label>For a request (optional)<select value={f.request_id} onChange={(e) => setF({ ...f, request_id: e.target.value })}><option value="">Not for a request</option>{reqs.filter((r) => !r.closed).map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}</select></label>
          <label>Class (optional)<select value={f.class_id} onChange={(e) => setF({ ...f, class_id: e.target.value })}><option value="">—</option>{classes.map((c) => <option key={c.id} value={c.id}>{L(c.id)}</option>)}</select></label>
          <label>Link (optional)<input type="url" placeholder="https://…" value={f.link_url} onChange={(e) => setF({ ...f, link_url: e.target.value })} /></label>
          <label>File (optional, up to 10 MB)<input key={fileKey} type="file" onChange={(e) => setF({ ...f, file: e.target.files[0] || null })} /></label>
        </div>
        <label style={{ marginTop: 10 }}>Note (optional)<textarea rows={3} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
        <p><button disabled={busy}>{busy ? 'Sending…' : 'Send'}</button></p>
      </form>

      <h2 style={{ marginTop: 20 }}>What you sent</h2>
      <div className="stack">
        {items.length === 0 && <div className="card muted">Nothing sent yet.</div>}
        {items.map((x) => (
          <div className="card" key={x.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0 }}>{x.title}</h3>
              <span className={`pill ${DESK_STATUS[x.status][1]}`}>{DESK_STATUS[x.status][0]}</span>
            </div>
            <div className="muted">{KINDS[x.kind]}{x.class_id ? ` · ${L(x.class_id)}` : ''} · {fmtTime(x.created_at)}</div>
            {x.note && <p style={{ whiteSpace: 'pre-wrap' }}>{x.note}</p>}
            {x.admin_note && <div className="msg ok" style={{ whiteSpace: 'pre-wrap' }}><b>Administration:</b> {x.admin_note}</div>}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {x.link_url && <a href={x.link_url} target="_blank" rel="noopener noreferrer"><button type="button" className="ghost small">Open link</button></a>}
              {x.file_path && <button type="button" className="small" onClick={() => openDeskFile(x.file_path)}>Open {x.file_name || 'file'}</button>}
              {x.status === 'new' && <button type="button" className="small danger" onClick={() => withdraw(x)}>Withdraw</button>}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export default function Desk() {
  return (
    <Shell title="Admin inbox" subtitle="Send files, links and notes to the administration and follow their status" roles={ROLES}>
      <Inner />
    </Shell>
  );
}
