'use client';
import { useEffect, useState, useCallback, useMemo } from 'react';
import Shell, { Msg, Kpi, useAuth } from '../../components/Shell';
import { markSeen } from '../../lib/notify';
import { supabase, BASE } from '../../lib/supabase';
import Rate from '../../components/Rate';
import { fmtDate, fmtTime, isOverdue, openFile, SUB_STATUS, openSubmissionFile, uploadSubmissionFile } from '../../lib/posts';

const ROLES = ['parent'];

function Thread({ task, child, comments, onSent }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const mine = comments.filter((c) => c.task_id === task.id && c.student_id === child.student_id);
  const send = async (e) => {
    e.preventDefault(); if (!text.trim()) return;
    setBusy(true);
    const { error } = await supabase.from('task_comments').insert({ task_id: task.id, student_id: child.student_id, body: text.trim() });
    setBusy(false);
    if (error) return alert(error.message);
    setText(''); onSent();
  };
  return (
    <div className="thread">
      {mine.map((c) => <div key={c.id} className="cmt"><b>{c.author_name}</b> <small className="muted">{fmtTime(c.created_at)}</small><div>{c.body}</div></div>)}
      <form onSubmit={send} style={{ display: 'flex', gap: 8 }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask the teacher a question…" maxLength={2000} />
        <button disabled={busy || !text.trim()}>Send</button>
      </form>
    </div>
  );
}

function Submit({ task, child, sub, onSent }) {
  const [text, setText] = useState(sub?.body || '');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState(!sub);
  const st = sub && SUB_STATUS[sub.status];
  const send = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const up = file ? await uploadSubmissionFile(task.class_id, child.student_id, file) : { file_path: sub?.file_path || null, file_name: sub?.file_name || null };
      const { error } = await supabase.rpc('submit_task_work', { p_task: task.id, p_student: child.student_id, p_body: text, p_file_path: up.file_path, p_file_name: up.file_name });
      if (error) throw error;
      setFile(null); setOpen(false); onSent();
    } catch (x) { setErr(x.message || String(x)); }
    setBusy(false);
  };
  return (
    <div style={{ marginTop: 10, padding: 10, border: '1.5px solid var(--line)', borderRadius: 10 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <b>My work</b>{st && <span className={`pill ${st.cls}`}>{st.label}</span>}
        {sub && <small className="muted">sent {fmtTime(sub.submitted_at)}</small>}
        {sub && !open && <button type="button" className="small ghost" onClick={() => setOpen(true)}>{sub.status === 'revise' ? 'Revise and send again' : 'Edit / send again'}</button>}
      </div>
      {sub && !open && <div style={{ marginTop: 6 }}>
        {sub.body && <div style={{ whiteSpace: 'pre-wrap' }}>{sub.body}</div>}
        {sub.file_path && <button type="button" className="ghost small" onClick={() => openSubmissionFile(sub.file_path)}>{sub.file_name || 'My file'}</button>}
      </div>}
      {sub && sub.status !== 'submitted' && (sub.feedback || sub.grade) && (
        <div style={{ marginTop: 8, padding: 8, borderRadius: 8, background: sub.status === 'revise' ? 'var(--badbg)' : 'var(--okbg)' }}>
          <b>Teacher{sub.reviewed_by_name ? ` ${sub.reviewed_by_name}` : ''}:</b>{sub.grade && <> <span className="chip">{sub.grade}</span></>}
          {sub.feedback && <div style={{ whiteSpace: 'pre-wrap' }}>{sub.feedback}</div>}
          <small className="muted">{fmtTime(sub.reviewed_at)}</small>
        </div>)}
      {open && <form onSubmit={send} style={{ display: 'grid', gap: 8, marginTop: 8 }}>
        <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write your answer here (optional if you attach a file)…" maxLength={8000} />
        <label>Attach a file, photo or recording (up to 10 MB){sub?.file_name && !file ? ` · current: ${sub.file_name}` : ''}<input type="file" onChange={(e) => setFile(e.target.files[0] || null)} /></label>
        {err && <div className="msg err">{err}</div>}
        <div style={{ display: 'flex', gap: 8 }}><button disabled={busy || (!text.trim() && !file && !sub?.file_path)}>{busy ? 'Sending…' : sub ? 'Send again' : 'Submit my work'}</button>{sub && <button type="button" className="ghost" onClick={() => setOpen(false)}>Cancel</button>}</div>
      </form>}
    </div>
  );
}

function Inner() {
  const [tab, setTab] = useState('classes');
  const [rows, setRows] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [news, setNews] = useState([]);
  const [done, setDone] = useState([]);
  const [comments, setComments] = useState([]);
  const [subs, setSubs] = useState([]);
  const [lnotes, setLnotes] = useState([]);
  const [certs, setCerts] = useState([]);
  const [evals, setEvals] = useState([]);
  const [reports, setReports] = useState([]);
  const me = useAuth();
  const counts = me.counts;
  const [fresh, setFresh] = useState({ task: [], note: [], feedback: [], report: [] });
  useEffect(() => {
    if (!counts) return;
    if (tab === 'tasks' && (counts.taskIds.length || counts.commentIds.length || counts.feedbackKeys.length)) {
      setFresh((f) => ({ ...f, task: [...f.task, ...counts.taskIds], feedback: [...f.feedback, ...counts.feedbackKeys] }));
      markSeen(me, 'task', counts.taskIds); markSeen(me, 'comment', counts.commentIds); markSeen(me, 'feedback', counts.feedbackKeys);
    }
    if (tab === 'reports' && counts.reportIds.length) {
      setFresh((f) => ({ ...f, report: [...f.report, ...counts.reportIds] }));
      markSeen(me, 'report', counts.reportIds);
    }
    if (tab === 'notes' && counts.noteIds.length) {
      setFresh((f) => ({ ...f, note: [...f.note, ...counts.noteIds] }));
      markSeen(me, 'note', counts.noteIds);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, counts]);
  const [who, setWho] = useState('');     // student id filter
  const [convo, setConvo] = useState(new Set()); // classes that give a statement of attendance
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    const [o, t, a, d, c, ce, sb, ln, ev, rpt] = await Promise.all([
      supabase.rpc('family_overview'),
      supabase.from('tasks').select('*').order('created_at', { ascending: false }),
      supabase.from('announcements').select('*').order('created_at', { ascending: false }),
      supabase.from('task_done').select('*'),
      supabase.from('task_comments').select('*').order('created_at'),
      supabase.from('certificates').select('student_id,class_id,status,certificate_no,issued_on'),
      supabase.from('task_submissions').select('*'),
      supabase.from('class_notes').select('*').order('created_at', { ascending: false }),
      supabase.from('evaluations').select('id,class_id,student_id,status,lang,ratings,recommend,liked,improve,center_only,return_note'),
      supabase.from('student_reports').select('*').order('published_at', { ascending: false }),
    ]);
    const [kl, kc] = await Promise.all([supabase.from('classes').select('id,course_id'), supabase.from('courses').select('id,course_type')]);
    const ids = new Set((kc.data || []).filter((x) => x.course_type === 'conversation').map((x) => x.id));
    setConvo(new Set((kl.data || []).filter((x) => ids.has(x.course_id)).map((x) => x.id)));
    setReports(rpt.data || []);
    setEvals(ev.data || []);
    setSubs(sb.data || []); setLnotes(ln.data || []);
    setCerts(ce.data || []);
    setRows(o.data || []); setTasks(t.data || []); setNews(a.data || []); setDone(d.data || []); setComments(c.data || []);
    setLoaded(true);
  }, []);
  useEffect(() => { load(); }, [load]);

  const kids = useMemo(() => { const m = new Map(); rows.forEach((r) => m.set(r.student_id, r.student_name)); return [...m].map(([id, name]) => ({ id, name })); }, [rows]);
  const classLabel = (r) => r.class_name + (r.level && !String(r.class_name).includes(r.level) ? ' · ' + r.level : '');
  const shownRows = rows.filter((r) => !who || r.student_id === who);
  const myClassIds = new Set(shownRows.map((r) => r.class_id));
  const labelOf = Object.fromEntries(rows.map((r) => [r.class_id, classLabel(r)]));
  const shownTasks = tasks.filter((t) => myClassIds.has(t.class_id));
  const shownNotes = lnotes.filter((n) => myClassIds.has(n.class_id));
  const shownNews = news.filter((n) => !n.class_id || myClassIds.has(n.class_id));
  const finished = (r) => r.enrollment_status === 'completed' || r.class_status === 'completed' || (r.total && r.held >= r.total);
  const evalOf = (r) => evals.find((e) => e.class_id === r.class_id && e.student_id === r.student_id);
  const toRate = shownRows.filter((r) => finished(r) && (!evalOf(r) || evalOf(r).status === 'returned'));
  const returnedCount = evals.filter((e) => e.status === 'returned').length;
  const isDone = (tid, sid) => done.some((d) => d.task_id === tid && d.student_id === sid);
  const toggle = async (tid, sid) => {
    if (isDone(tid, sid)) await supabase.from('task_done').delete().eq('task_id', tid).eq('student_id', sid);
    else await supabase.from('task_done').insert({ task_id: tid, student_id: sid });
    load();
  };
  const open = shownTasks.filter((t) => shownRows.filter((r) => r.class_id === t.class_id).some((r) => !isDone(t.id, r.student_id))).length;

  if (loaded && rows.length === 0) return <div className="card"><h2>Nothing here yet</h2><p className="muted">No classes are linked to this login. Ask the center to check your invite code.</p></div>;

  return (
    <>
      <div className="grid">
        <Kpi icon="classes" label="Classes" value={new Set(shownRows.map((r) => r.class_id)).size} />
        <Kpi icon="posts" label="Tasks to do" value={open} tone={open ? 'warn' : ''} />
        <Kpi icon="sessions" label="Announcements" value={shownNews.length} />
      </div>
      {kids.length > 1 && (
        <div className="tabs"><button className={!who ? 'on' : ''} onClick={() => setWho('')}>All children</button>
          {kids.map((k) => <button key={k.id} className={who === k.id ? 'on' : ''} onClick={() => setWho(k.id)}>{k.name}</button>)}</div>
      )}
      <div className="tabs">{[['classes', 'My classes', 0], ['tasks', 'Tasks', counts ? counts.taskIds.length + counts.commentIds.length + counts.feedbackKeys.length : 0], ['notes', 'Lecture notes', counts ? counts.noteIds.length : 0], ['reports', 'My reports', counts ? counts.reportIds.length : 0], ['news', 'Announcements', me.unread || 0], ['rate', 'Rate your course', toRate.length]].map(([k, l, n]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}{n > 0 && <i className="navbadge" style={{ marginInlineStart: 6 }}>{n}</i>}</button>)}</div>

      {tab === 'classes' && (
        <div className="two">{shownRows.map((r) => {
          const pct = r.total ? Math.round(100 * Math.min(r.held, r.total) / r.total) : 0;
          const st = r.enrollment_status === 'completed' || r.class_status === 'completed' ? 'completed' : 'active';
          return (
            <div className="card classcard" key={r.student_id + r.class_id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><h3>{classLabel(r)}</h3><span className={`stxt ${st}`}>{st}</span></div>
              {kids.length > 1 && <div className="muted">Student: <b>{r.student_name}</b></div>}
              <div className="muted">Teacher: {r.teacher_name}{r.schedule_note ? ` · ${r.schedule_note}` : ''}</div>
              <div><span className="bar" style={{ width: 180 }}><i style={{ width: `${pct}%` }} /></span> {r.held}/{r.total} sessions · {pct}%</div>
              <div className="chips"><span className="chip">Attended {r.attended}</span><span className="chip absent">Absent {r.absences}</span></div>
              {(() => { const ce = certs.find((x) => x.student_id === r.student_id && x.class_id === r.class_id); if (convo.has(r.class_id)) return ce && ce.status === 'issued'
                ? <div><div className="muted">Statement of attendance issued on {fmtDate(ce.issued_on)}</div><a href={`${BASE}/certificate/?s=${r.student_id}&c=${r.class_id}`}><button type="button" className="small">Print or save my statement</button></a></div>
                : <div className="muted">Statement of attendance: not issued yet</div>; return ce && ce.status === 'issued'
                ? <div className="certok"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#16a34a" /><path d="M6.8 12.5l3.5 3.5 7-7.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg><div><b>Certificate issued</b><small>{fmtDate(ce.issued_on)} · No. {ce.certificate_no}</small></div></div>
                : <div className="muted">{ce && ce.status === 'pending_admin' ? 'Certificate: being reviewed' : 'Certificate: not issued yet'}</div>; })()}
            </div>
          );
        })}</div>
      )}

      {tab === 'reports' && (
        <div className="stack">
          {reports.filter((x) => myClassIds.has(x.class_id)).length === 0 && <div className="card muted">No report yet. Your teacher publishes it at the end of the course.</div>}
          {reports.filter((x) => myClassIds.has(x.class_id)).map((x) => (
            <div className="card" key={x.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0 }}>{labelOf[x.class_id]}{fresh.report.includes(String(x.id)) && <span className="ackflag" style={{ marginInlineStart: 8 }}>New</span>}</h3>
                {x.outcome && <span className="pill active">{{ achieved: 'Level achieved', partial: 'Level partly achieved', not_yet: 'Level not yet achieved' }[x.outcome]}</span>}
              </div>
              <div className="muted">{x.author_name} · {fmtDate(x.published_at)}</div>
              {x.comment && <p style={{ whiteSpace: 'pre-wrap' }} dir="auto">{x.comment}</p>}
              <p><a href={`${BASE}/report/?id=${x.id}`}><button type="button" className="small">Open the full report</button></a></p>
            </div>
          ))}
        </div>
      )}

      {tab === 'notes' && (
        <div className="stack">
          {shownNotes.length === 0 && <div className="card muted">No lecture notes yet.</div>}
          {shownNotes.map((n) => (
            <div className="card" key={n.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0 }}>{n.title}{fresh.note.includes(String(n.id)) && <span className="ackflag" style={{ marginInlineStart: 8 }}>New</span>}</h3>
                {n.for_date && <span className="pill active">For {fmtDate(n.for_date)}</span>}
              </div>
              <div className="muted">{labelOf[n.class_id]} · {n.author_name} · {fmtDate(n.created_at)}</div>
              {n.body && <p style={{ whiteSpace: 'pre-wrap' }}>{n.body}</p>}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {n.link_url && <a href={n.link_url} target="_blank" rel="noopener noreferrer"><button type="button" className="ghost small">Open link</button></a>}
                {n.file_path && <button type="button" className="small" onClick={() => openFile(n.file_path, n.file_name)}>Download {n.file_name || 'file'}</button>}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'rate' && (
        <div className="stack">
          {toRate.length === 0 && <div className="card muted">No course is waiting for your review. When a course ends, the review form appears here.</div>}
          {toRate.map((r) => (
            <div key={r.student_id + r.class_id}>
              {kids.length > 1 && <div className="muted" style={{ margin: '4px 0' }}>Student: <b>{r.student_name}</b></div>}
              <Rate key={r.class_id + r.student_id + (evalOf(r)?.status || 'new')} existing={evalOf(r)?.status === 'returned' ? evalOf(r) : undefined} cls={{ class_id: r.class_id, student_id: r.student_id, label: classLabel(r), teacher: r.teacher_name }} onDone={load} />
            </div>
          ))}
          {evals.length > 0 && toRate.length === 0 && <div className="card">Thank you. Your review reached the center.</div>}
        </div>
      )}

      {tab === 'tasks' && (
        <div className="stack">
          {shownTasks.length === 0 && <div className="card muted">No tasks yet.</div>}
          {shownTasks.map((t) => {
            const mine = shownRows.filter((r) => r.class_id === t.class_id);
            return (
              <div className="card" key={t.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0 }}>{t.title}{fresh.task.includes(String(t.id)) && <span className="ackflag" style={{ marginInlineStart: 8 }}>New</span>}{mine.some((r) => fresh.feedback.includes(t.id + '|' + r.student_id)) && <span className="ackflag" style={{ marginInlineStart: 8 }}>Teacher feedback</span>}</h3>
                  {t.due_date && <span className={`pill ${isOverdue(t.due_date) && !mine.every((r) => isDone(t.id, r.student_id)) ? 'unpaid' : 'active'}`}>Due {fmtDate(t.due_date)}</span>}
                </div>
                <div className="muted">{labelOf[t.class_id]} · posted by {t.author_name} · {fmtDate(t.created_at)}</div>
                {t.instructions && <p style={{ whiteSpace: 'pre-wrap' }}>{t.instructions}</p>}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {t.link_url && <a href={t.link_url} target="_blank" rel="noopener noreferrer"><button type="button" className="ghost small">Open link</button></a>}
                  {t.file_path && <button type="button" className="ghost small" onClick={() => openFile(t.file_path, t.file_name)}>Download {t.file_name || 'file'}</button>}
                </div>
                {mine.map((r) => (
                  <div key={r.student_id} style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--line)' }}>
                    <label style={{ display: 'flex', gap: 8, alignItems: 'center', flexDirection: 'row' }}>
                      <input type="checkbox" style={{ width: 'auto' }} checked={isDone(t.id, r.student_id)} onChange={() => toggle(t.id, r.student_id)} />
                      <span>{kids.length > 1 ? `${r.student_name}: ` : ''}Mark as done</span>
                    </label>
                    <Submit key={t.id + r.student_id + (subs.find((x) => x.task_id === t.id && x.student_id === r.student_id)?.submitted_at || '')} task={t} child={r} sub={subs.find((x) => x.task_id === t.id && x.student_id === r.student_id)} onSent={load} />
                    <Thread task={t} child={r} comments={comments} onSent={load} />
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'news' && (
        <div className="stack">
          {shownNews.length === 0 && <div className="card muted">No announcements yet.</div>}
          {shownNews.map((n) => (
            <div className="card" key={n.id}>
              <h3 style={{ margin: 0 }}>{n.title}</h3>
              <div className="muted">{n.class_id ? labelOf[n.class_id] : 'SkillBridge'} · {n.author_name} · {fmtTime(n.created_at)}</div>
              {n.body && <p style={{ whiteSpace: 'pre-wrap' }}>{n.body}</p>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default function Parent() {
  return (
    <Shell title="My learning" subtitle="Classes, tasks and announcements" roles={ROLES}>
      <Inner />
    </Shell>
  );
}
