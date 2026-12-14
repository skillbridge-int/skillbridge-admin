'use client';
import { useEffect, useState, useCallback } from 'react';
import Shell, { Msg } from '../../components/Shell';
import { supabase } from '../../lib/supabase';
import { useClassLabels } from '../../lib/labels';
import { fmtDate, fmtTime, isOverdue } from '../../lib/posts';
import { KINDS, DESK_STATUS, openDeskFile } from '../../lib/desk';

const ROLES = ['admin'];
const TABS = [['new', 'New'], ['received', 'Received'], ['revision', 'Needs changes'], ['approved', 'Approved'], ['archived', 'Archived'], ['all', 'All'], ['requests', 'Requests']];

function Item({ x, teacher, L, reload }) {
  const [note, setNote] = useState(x.admin_note || '');
  const [msg, setMsg] = useState(null);
  const set = async (status) => {
    const { error } = await supabase.from('desk_items').update({ status, admin_note: note.trim() || null, status_at: new Date().toISOString() }).eq('id', x.id);
    if (error) return setMsg({ type: 'err', text: error.message });
    reload();
  };
  return (
    <div className="card">
      <Msg msg={msg} />
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0 }}>{x.title}</h3>
        <span className={`pill ${DESK_STATUS[x.status][1]}`}>{DESK_STATUS[x.status][0]}</span>
      </div>
      <div className="muted"><b>{teacher || x.teacher_id}</b> · {KINDS[x.kind]}{x.class_id ? ` · ${L(x.class_id)}` : ''} · {fmtTime(x.created_at)}</div>
      {x.note && <p style={{ whiteSpace: 'pre-wrap' }}>{x.note}</p>}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
        {x.link_url && <a href={x.link_url} target="_blank" rel="noopener noreferrer"><button type="button" className="ghost small">Open link</button></a>}
        {x.file_path && <button type="button" className="small" onClick={() => openDeskFile(x.file_path)}>Open {x.file_name || 'file'}</button>}
      </div>
      <label>Your reply to the teacher (optional)<textarea rows={2} dir="auto" value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <p style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {x.status !== 'received' && <button className="small" onClick={() => set('received')}>Mark received</button>}
        {x.status !== 'approved' && <button className="small" onClick={() => set('approved')}>Approve</button>}
        {x.status !== 'revision' && <button className="small ghost" onClick={() => set('revision')}>Ask for changes</button>}
        {x.status !== 'archived' && <button className="small ghost" onClick={() => set('archived')}>Archive</button>}
        {x.status !== 'new' && <button className="small ghost" onClick={() => set(x.status)}>Save reply</button>}
      </p>
    </div>
  );
}

function Requests({ reqs, items, teachers, reload }) {
  const [f, setF] = useState({ title: '', details: '', due_date: '', who: 'all' });
  const [msg, setMsg] = useState(null);
  const add = async (e) => {
    e.preventDefault(); setMsg(null);
    const row = { title: f.title.trim(), details: f.details.trim() || null, due_date: f.due_date || null, audience: f.who === 'all' ? 'all' : 'teacher', teacher_id: f.who === 'all' ? null : f.who };
    const { error } = await supabase.from('desk_requests').insert(row);
    if (error) return setMsg({ type: 'err', text: error.message });
    setF({ title: '', details: '', due_date: '', who: 'all' }); setMsg({ type: 'ok', text: 'Request sent. The teacher sees a red notice until they reply.' }); reload();
  };
  const toggle = async (r) => { await supabase.from('desk_requests').update({ closed: !r.closed }).eq('id', r.id); reload(); };
  const del = async (r) => { if (!confirm(`Delete the request "${r.title}"? Files already sent stay in the inbox.`)) return; await supabase.from('desk_requests').delete().eq('id', r.id); reload(); };
  const active = teachers.filter((t) => t.status === 'active');
  return (
    <>
      <Msg msg={msg} />
      <form className="card" onSubmit={add}>
        <h2>Ask a teacher for a file</h2>
        <div className="fields">
          <label>What do you need?<input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Lesson plan for next week" /></label>
          <label>From<select value={f.who} onChange={(e) => setF({ ...f, who: e.target.value })}><option value="all">All teachers</option>{active.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
          <label>Due date (optional)<input type="date" value={f.due_date} onChange={(e) => setF({ ...f, due_date: e.target.value })} /></label>
        </div>
        <label style={{ marginTop: 10 }}>Details (optional)<textarea rows={2} dir="auto" value={f.details} onChange={(e) => setF({ ...f, details: e.target.value })} /></label>
        <p><button>Send request</button></p>
      </form>
      <div className="stack">
        {reqs.length === 0 && <div className="card muted">No requests yet.</div>}
        {reqs.map((r) => {
          const who = r.audience === 'all' ? active : active.filter((t) => t.id === r.teacher_id);
          const got = new Set(items.filter((i) => i.request_id === r.id).map((i) => i.teacher_id));
          return (
            <div className="card" key={r.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0 }}>{r.title}</h3>
                <span className={`pill ${r.closed ? '' : 'active'}`}>{r.closed ? 'Closed' : 'Open'}</span>
              </div>
              <div className="muted">{r.audience === 'all' ? 'All teachers' : (teachers.find((t) => t.id === r.teacher_id) || {}).name} · asked {fmtDate(r.created_at)}{r.due_date && <> · <span className={isOverdue(r.due_date) && !r.closed ? 'pill unpaid' : 'pill'}>Due {fmtDate(r.due_date)}</span></>}</div>
              {r.details && <p style={{ whiteSpace: 'pre-wrap' }}>{r.details}</p>}
              <div className="muted">{who.filter((t) => got.has(t.id)).length} of {who.length} sent</div>
              {who.map((t) => <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}><span>{t.name}</span><span className={`pill ${got.has(t.id) ? 'completed' : 'unpaid'}`}>{got.has(t.id) ? 'Sent' : 'Not yet'}</span></div>)}
              <p style={{ display: 'flex', gap: 8 }}><button className="small ghost" onClick={() => toggle(r)}>{r.closed ? 'Reopen' : 'Close request'}</button><button className="small danger" onClick={() => del(r)}>Delete</button></p>
            </div>
          );
        })}
      </div>
    </>
  );
}

function Inner() {
  const L = useClassLabels();
  const [items, setItems] = useState([]);
  const [reqs, setReqs] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [tab, setTab] = useState('new');
  const [q, setQ] = useState('');
  const load = useCallback(async () => {
    const [i, r, t] = await Promise.all([
      supabase.from('desk_items').select('*').order('created_at', { ascending: false }),
      supabase.from('desk_requests').select('*').order('created_at', { ascending: false }),
      supabase.from('teachers').select('id,name,status').order('name'),
    ]);
    setItems(i.data || []); setReqs(r.data || []); setTeachers(t.data || []);
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('sb:refresh'));
  }, []);
  useEffect(() => { load(); }, [load]);
  const nm = Object.fromEntries(teachers.map((t) => [t.id, t.name]));
  const count = (s) => items.filter((x) => x.status === s).length;
  const shown = items.filter((x) => (tab === 'all' || x.status === tab) && (!q || (x.title + ' ' + (nm[x.teacher_id] || '')).toLowerCase().includes(q.toLowerCase())));
  return (
    <>
      <div className="tabs">
        {TABS.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}{k !== 'all' && k !== 'requests' && count(k) > 0 && k === 'new' && <i className="navbadge" style={{ marginInlineStart: 6 }}>{count(k)}</i>}</button>)}
      </div>
      {tab === 'requests' ? <Requests reqs={reqs} items={items} teachers={teachers} reload={load} /> : (
        <>
          <input placeholder="Search by title or teacher…" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 360, marginBottom: 12 }} />
          <div className="stack">
            {shown.length === 0 && <div className="card muted">Nothing here.</div>}
            {shown.map((x) => <Item key={x.id + x.status + (x.status_at || '')} x={x} teacher={nm[x.teacher_id]} L={L} reload={load} />)}
          </div>
        </>
      )}
    </>
  );
}

export default function Inbox() {
  return (
    <Shell title="Teacher inbox" subtitle="Files, links and notes your teachers send you, and the files you ask them for" roles={ROLES}>
      <Inner />
    </Shell>
  );
}
