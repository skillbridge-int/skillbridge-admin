'use client';
import { useEffect, useState, useCallback } from 'react';
import Shell, { Msg, useAuth } from '../../components/Shell';
import { supabase } from '../../lib/supabase';
import { useClassLabels } from '../../lib/labels';
import { markSeen } from '../../lib/notify';
import { fmtDate, fmtTime, isOverdue, openFile, uploadTaskFile, SUB_STATUS, openSubmissionFile } from '../../lib/posts';

const ROLES = ['admin', 'coordinator', 'teacher'];

function Review({ task, student, sub, onChange }) {
  const [grade, setGrade] = useState(sub.grade || '');
  const [fb, setFb] = useState(sub.feedback || '');
  const [busy, setBusy] = useState(false);
  const st = SUB_STATUS[sub.status];
  const decide = async (status) => {
    setBusy(true);
    const { error } = await supabase.rpc('review_task_work', { p_task: task.id, p_student: student.student_id, p_status: status, p_grade: grade, p_feedback: fb });
    setBusy(false);
    if (error) return alert(error.message);
    onChange();
  };
  return (
    <div style={{ margin: '8px 0', padding: 10, border: '2px solid var(--blue2)', borderRadius: 10, background: 'rgba(30,149,233,.06)' }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <b>Submitted work</b><span className={`pill ${st.cls}`}>{st.label}</span><small className="muted">{fmtTime(sub.submitted_at)}</small>
      </div>
      {sub.body && <div style={{ whiteSpace: 'pre-wrap', margin: '6px 0' }}>{sub.body}</div>}
      {sub.file_path && <p style={{ margin: '6px 0' }}><button type="button" className="small" onClick={() => openSubmissionFile(sub.file_path)}>Open {sub.file_name || 'file'}</button></p>}
      <div className="fields">
        <label>Mark / result (optional)<input value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="e.g. 8/10, Excellent, B+" maxLength={40} /></label>
      </div>
      <label style={{ marginTop: 8 }}>Correction / feedback for the student<textarea rows={3} value={fb} onChange={(e) => setFb(e.target.value)} placeholder="What was good, what to correct…" maxLength={4000} /></label>
      <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
        <button className="small" disabled={busy} onClick={() => decide('reviewed')}>{sub.status === 'reviewed' ? 'Update correction' : 'Send correction'}</button>
        <button className="small ghost" disabled={busy} onClick={() => decide('revise')}>Ask to revise and resend</button>
      </div>
      {sub.status !== 'submitted' && sub.reviewed_at && <small className="muted">Last answered {fmtTime(sub.reviewed_at)}{sub.reviewed_by_name ? ` by ${sub.reviewed_by_name}` : ''}</small>}
    </div>
  );
}

function StudentThread({ task, student, comments, isDone, sub, onChange }) {
  const [text, setText] = useState('');
  const mine = comments.filter((c) => c.task_id === task.id && c.student_id === student.student_id);
  const send = async (e) => {
    e.preventDefault(); if (!text.trim()) return;
    const { error } = await supabase.from('task_comments').insert({ task_id: task.id, student_id: student.student_id, body: text.trim() });
    if (error) return alert(error.message);
    setText(''); onChange();
  };
  return (
    <div style={{ padding: '10px 0', borderTop: '1px solid var(--line)' }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <b>{student.name}</b><span className={`pill ${isDone ? 'paid' : 'unpaid'}`}>{isDone ? 'done' : 'not done'}</span>{sub && sub.status === 'submitted' && <span className="pill active">New work to correct</span>}
      </div>
      {sub && <Review key={sub.task_id + sub.submitted_at + sub.status} task={task} student={student} sub={sub} onChange={onChange} />}
      <div className="thread">
        {mine.map((c) => <div key={c.id} className="cmt"><b>{c.author_name}</b> <small className="muted">{fmtTime(c.created_at)}</small><div>{c.body}</div></div>)}
        <form onSubmit={send} style={{ display: 'flex', gap: 8 }}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={`Reply to ${student.name}'s family…`} maxLength={2000} />
          <button className="small" disabled={!text.trim()}>Send</button>
        </form>
      </div>
    </div>
  );
}

function Inner() {
  const me = useAuth();
  const L = useClassLabels();
  const [tab, setTab] = useState('tasks');
  const [classes, setClasses] = useState([]);
  const [cid, setCid] = useState('');
  const [tasks, setTasks] = useState([]);
  const [news, setNews] = useState([]);
  const [done, setDone] = useState([]);
  const [comments, setComments] = useState([]);
  const [subs, setSubs] = useState([]);
  const [rosters, setRosters] = useState({});
  const [openT, setOpenT] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [t, setT] = useState({ title: '', instructions: '', due_date: '', link_url: '', file: null });
  const [a, setA] = useState({ audience: '', person: '', important: false, title: '', body: '' });
  const [people, setPeople] = useState([]);
  const [track, setTrack] = useState({});
  const err = (e) => setMsg({ type: 'err', text: e.message || String(e) });

  const load = useCallback(async () => {
    const [c, tk, an, dn, cm, sb] = await Promise.all([
      supabase.from('classes').select('id,status').in('status', ['active', 'completed']).order('id'),
      supabase.from('tasks').select('*').order('created_at', { ascending: false }),
      supabase.from('announcements').select('*').order('created_at', { ascending: false }),
      supabase.from('task_done').select('*'),
      supabase.from('task_comments').select('*').order('created_at'),
      supabase.from('task_submissions').select('*'),
    ]);
    setSubs(sb.data || []);
    if (me.role === 'admin') { const pr = await supabase.from('profiles').select('id,full_name,role').neq('role', 'admin').order('full_name'); setPeople(pr.data || []); }
    const all = c.data || [];
    const cl = all.filter((x) => x.status === 'active'); // new posts go to active classes only
    setClasses(cl); setTasks(tk.data || []); setNews(an.data || []); setDone(dn.data || []); setComments(cm.data || []);
    const r = {};
    await Promise.all(all.map(async (x) => { const { data } = await supabase.rpc('roster_of', { cid: x.id }); r[x.id] = data || []; }));
    setRosters(r);
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const q = new URLSearchParams(window.location.search).get('task'); if (q) setOpenT(Number(q)); }, []);
  useEffect(() => {
    if (!openT) return;
    const ids = comments.filter((c) => c.task_id === openT && c.author_id !== me.id).map((c) => c.id);
    if (ids.length) markSeen(me, 'comment', ids);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openT, comments]);
  useEffect(() => { if (classes.length === 1) setCid(classes[0].id); }, [classes]);

  const addTask = async (e) => {
    e.preventDefault(); setMsg(null);
    if (!cid) return err({ message: 'Choose a class first.' });
    setBusy(true);
    try {
      const up = t.file ? await uploadTaskFile(cid, t.file) : {};
      const { error } = await supabase.from('tasks').insert({ class_id: cid, title: t.title.trim(), instructions: t.instructions || null, due_date: t.due_date || null, link_url: t.link_url || null, ...up });
      if (error) throw error;
      setT({ title: '', instructions: '', due_date: '', link_url: '', file: null }); e.target.reset();
      setMsg({ type: 'ok', text: 'Task posted. Students and parents can see it now.' }); load();
    } catch (x) { err(x); }
    setBusy(false);
  };
  const addNews = async (e) => {
    e.preventDefault(); setMsg(null);
    const sel = a.audience; // '', all, teachers, families, person, or a class id
    let row = { title: a.title.trim(), body: a.body || null, important: !!a.important };
    if (me.role === 'admin') {
      if (sel === '__person') { if (!a.person) return err({ message: 'Choose the person.' }); row = { ...row, audience: 'person', target_profile: a.person }; }
      else if (['all', 'teachers', 'families'].includes(sel)) row = { ...row, audience: sel };
      else if (sel || cid) row = { ...row, audience: 'class', class_id: sel || cid };
      else row = { ...row, audience: 'all' };
    } else {
      if (!cid) return err({ message: 'Choose a class first.' });
      row = { ...row, audience: 'class', class_id: cid };
    }
    setBusy(true);
    const { error } = await supabase.from('announcements').insert(row);
    setBusy(false);
    if (error) return err(error);
    setA({ audience: '', person: '', important: false, title: '', body: '' }); setMsg({ type: 'ok', text: 'Announcement posted. Everyone it is sent to will see a red notice until they confirm they read it.' }); load();
  };
  const showTrack = async (x) => {
    if (track[x.id]) return setTrack({ ...track, [x.id]: null });
    const r = await supabase.rpc('announcement_status', { aid: x.id });
    setTrack({ ...track, [x.id]: r.data || [] });
  };
  const delTask = async (x) => { if (!confirm(`Delete the task "${x.title}" and its replies?`)) return; if (x.file_path) await supabase.storage.from('task-files').remove([x.file_path]); const { error } = await supabase.from('tasks').delete().eq('id', x.id); if (error) return err(error); load(); };
  const delNews = async (x) => { if (!confirm(`Delete "${x.title}"?`)) return; const { error } = await supabase.from('announcements').delete().eq('id', x.id); if (error) return err(error); load(); };

  const shownTasks = tasks.filter((x) => !cid || x.class_id === cid);
  const shownNews = news.filter((x) => !cid || x.class_id === cid || !x.class_id);
  const classPicker = (
    <label>Class<select value={cid} onChange={(e) => setCid(e.target.value)}>
      <option value="">{classes.length > 1 ? 'All my classes' : '—'}</option>
      {classes.map((c) => <option key={c.id} value={c.id}>{L(c.id)}</option>)}</select></label>
  );

  return (
    <>
      <Msg msg={msg} />
      <div className="tabs">{[['tasks', 'Tasks'], ['news', 'Announcements']].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>

      {tab === 'tasks' && (
        <div className="stack">
          <form className="card" onSubmit={addTask}>
            <h2>New task</h2>
            <div className="fields">
              {classPicker}
              <label>Title<input required value={t.title} onChange={(e) => setT({ ...t, title: e.target.value })} /></label>
              <label>Due date<input type="date" value={t.due_date} onChange={(e) => setT({ ...t, due_date: e.target.value })} /></label>
              <label>Link (optional)<input type="url" placeholder="https://…" value={t.link_url} onChange={(e) => setT({ ...t, link_url: e.target.value })} /></label>
              <label>File (optional, up to 10 MB)<input type="file" onChange={(e) => setT({ ...t, file: e.target.files[0] || null })} /></label>
            </div>
            <label style={{ marginTop: 10 }}>Instructions<textarea rows={3} value={t.instructions} onChange={(e) => setT({ ...t, instructions: e.target.value })} /></label>
            <p><button disabled={busy}>{busy ? 'Posting…' : 'Post task'}</button></p>
          </form>

          {shownTasks.length === 0 && <div className="card muted">No tasks yet{cid ? ' for this class' : ''}.</div>}
          {shownTasks.map((x) => {
            const ros = rosters[x.class_id] || [];
            const nDone = ros.filter((r) => done.some((d) => d.task_id === x.id && d.student_id === r.student_id)).length;
            const nMsg = comments.filter((c) => c.task_id === x.id).length;
            const nSub = subs.filter((q) => q.task_id === x.id).length, nWait = subs.filter((q) => q.task_id === x.id && q.status === 'submitted').length;
            return (
              <div className="card" key={x.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0 }}>{x.title}</h3>
                  {x.due_date && <span className={`pill ${isOverdue(x.due_date) ? 'unpaid' : 'active'}`}>Due {fmtDate(x.due_date)}</span>}
                </div>
                <div className="muted">{L(x.class_id)} · {x.author_name} · {fmtDate(x.created_at)}</div>
                {x.instructions && <p style={{ whiteSpace: 'pre-wrap' }}>{x.instructions}</p>}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  {x.link_url && <a href={x.link_url} target="_blank" rel="noopener noreferrer"><button type="button" className="ghost small">Open link</button></a>}
                  {x.file_path && <button type="button" className="ghost small" onClick={() => openFile(x.file_path, x.file_name)}>{x.file_name || 'File'}</button>}
                  <span className="chip">{nDone}/{ros.length} done</span>
                  <span className="chip">{nSub} submitted</span>{nWait > 0 && <span className="pill active">{nWait} waiting for correction</span>}
                  <button type="button" className="ghost small" onClick={() => setOpenT(openT === x.id ? null : x.id)}>{openT === x.id ? 'Hide' : 'Students & replies'}{nMsg ? ` (${nMsg})` : ''}</button>
                  <button type="button" className="small danger" onClick={() => delTask(x)}>Delete</button>
                </div>
                {openT === x.id && ros.map((r) => <StudentThread key={r.student_id} task={x} student={r} sub={subs.find((q) => q.task_id === x.id && q.student_id === r.student_id)} comments={comments} isDone={done.some((d) => d.task_id === x.id && d.student_id === r.student_id)} onChange={load} />)}
                {openT === x.id && ros.length === 0 && <p className="muted">No active students in this class.</p>}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'news' && (
        <div className="stack">
          <form className="card" onSubmit={addNews}>
            <h2>New announcement</h2>
            <div className="fields">
              {me.role === 'admin'
                ? <label>Send to<select value={a.audience} onChange={(e) => setA({ ...a, audience: e.target.value })}><option value="">{cid ? 'The class chosen above' : 'Everyone'}</option><option value="teachers">All teachers</option><option value="families">All students and parents</option>{classes.map((c) => <option key={c.id} value={c.id}>{L(c.id)}</option>)}<option value="__person">One person…</option></select></label>
                : classPicker}
              {me.role === 'admin' && a.audience === '__person' && <label>Person<select required value={a.person} onChange={(e) => setA({ ...a, person: e.target.value })}><option value="">Choose…</option>{people.map((p) => <option key={p.id} value={p.id}>{p.full_name} ({p.role})</option>)}</select></label>}
              <label>Title<input required value={a.title} onChange={(e) => setA({ ...a, title: e.target.value })} /></label>
            </div>
            <label style={{ marginTop: 10 }}>Message<textarea rows={3} value={a.body} onChange={(e) => setA({ ...a, body: e.target.value })} /></label>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 8 }}><input type="checkbox" style={{ width: 'auto' }} checked={a.important} onChange={(e) => setA({ ...a, important: e.target.checked })} /> Mark as important (shown first, in red)</label>
            <p><button disabled={busy}>Post announcement</button></p>
          </form>
          {shownNews.length === 0 && <div className="card muted">No announcements yet.</div>}
          {shownNews.map((x) => (
            <div className="card" key={x.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><h3 style={{ margin: 0 }}>{x.title}</h3>{(x.author_id === me.id || me.role === 'admin') && <button className="small danger" onClick={() => delNews(x)}>Delete</button>}</div>
              <div className="muted">{{ all: 'Everyone', teachers: 'All teachers', families: 'All students and parents', person: 'One person' }[x.audience] || (x.class_id ? L(x.class_id) : 'Everyone')} · {x.author_name} · {fmtTime(x.created_at)}{x.important && <span className="ackflag" style={{ marginInlineStart: 8 }}>Important</span>}</div>
              {x.body && <p style={{ whiteSpace: 'pre-wrap' }}>{x.body}</p>}
              {me.role === 'admin' && x.requires_ack && <div>
                <button className="small ghost" onClick={() => showTrack(x)}>{track[x.id] ? 'Hide who confirmed' : 'Who confirmed?'}</button>
                {track[x.id] && <div style={{ marginTop: 8 }}>
                  <div className="muted">{track[x.id].filter((r) => r.read_at).length} of {track[x.id].length} confirmed</div>
                  {track[x.id].map((r) => <div key={r.profile_id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '3px 0' }}><span>{r.full_name} <small className="muted">({r.role})</small></span><span className={`pill ${r.read_at ? 'completed' : 'unpaid'}`}>{r.read_at ? 'Confirmed ' + new Date(r.read_at).toLocaleString() : 'Not yet'}</span></div>)}
                </div>}
              </div>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default function Posts() {
  return (
    <Shell title="Tasks & announcements" subtitle="Post homework and news for your classes, and answer questions from students and parents" roles={ROLES}>
      <Inner />
    </Shell>
  );
}
