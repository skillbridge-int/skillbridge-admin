'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import Shell, { Msg } from '../../components/Shell';
import { supabase } from '../../lib/supabase';
import { useClassLabels } from '../../lib/labels';
import { fmtDate } from '../../lib/posts';
import { SCALE, CRITERIA, TEMPLATES, NEXT, OUTCOME, templateFor, isFinished } from '../../lib/reportq';

const ROLES = ['teacher', 'admin'];

function Editor({ cls, student, report, isAdmin, label, onClose, reload }) {
  const [t, setT] = useState(report?.template || templateFor(cls.course_name, cls.course_type));
  const [r, setR] = useState(report?.ratings || {});
  const [outcome, setOutcome] = useState(report?.outcome || '');
  const [extN, setExtN] = useState(report?.extension_sessions || '');
  const [extSt, setExtSt] = useState(report?.extension_status || 'requested');
  const conv = cls.course_type === 'conversation';
  const [adminNote, setAdminNote] = useState(report?.admin_note || '');
  const [strengths, setStrengths] = useState(report?.strengths || '');
  const [improve, setImprove] = useState(report?.improve || '');
  const [next, setNext] = useState(report?.next_step || '');
  const [comment, setComment] = useState(report?.comment || '');
  const [facts, setFacts] = useState(report?.facts || null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const locked = report?.status === 'published';
  const submitted = report?.status === 'submitted';
  const ro = locked || (submitted && !isAdmin);
  useEffect(() => { if (!locked) supabase.rpc('report_facts', { cid: cls.id, sid: student.id }).then((x) => x.data && setFacts(x.data)); }, [cls.id, student.id, locked]);

  const save = async (status) => {
    setMsg(null);
    if (status === 'published' || status === 'submitted') {
      const missing = CRITERIA[t].filter((c) => !r[c[0]]);
      if (missing.length) return setMsg({ type: 'err', text: `Rate every skill first. Missing: ${missing.map((m) => m[1]).join(', ')}.` });
      if (!conv && !outcome) return setMsg({ type: 'err', text: 'Choose the level outcome.' });
      if (next === 'extend' && !extN) return setMsg({ type: 'err', text: 'Enter how many extra sessions are recommended.' });
      if (!next) return setMsg({ type: 'err', text: 'Choose the recommended next step.' });
      if (isAdmin && !confirm(`Publish this report for ${student.name}? The student will see it.`)) return;
      if (!isAdmin && !confirm(`Send this report for ${student.name} to the administration for review? You will not be able to edit it unless it is returned to you.`)) return;
    }
    setBusy(true);
    const target = status === 'published' && !isAdmin ? 'submitted' : status;
    const row = { class_id: cls.id, student_id: student.id, template: t, ratings: r, strengths: strengths.trim() || null, improve: improve.trim() || null, next_step: next || null, comment: comment.trim() || null, outcome: conv ? null : outcome || null, extension_sessions: next === 'extend' ? Number(extN) || null : null, ...(isAdmin && next === 'extend' ? { extension_status: extSt } : {}), facts: facts || {}, status: target, ...(isAdmin ? { admin_note: adminNote.trim() || null } : {}) };
    const q = report ? supabase.from('student_reports').update(row).eq('id', report.id) : supabase.from('student_reports').insert(row);
    const { error } = await q;
    setBusy(false);
    if (error) return setMsg({ type: 'err', text: error.message });
    reload(); onClose();
  };
  const sendBack = async () => {
    if (!adminNote.trim()) return setMsg({ type: 'err', text: 'Write a short note for the teacher first (what to change).' });
    await supabase.from('student_reports').update({ status: 'draft', admin_note: adminNote.trim() }).eq('id', report.id); reload(); onClose();
  };
  const unpublish = async () => { await supabase.from('student_reports').update({ status: 'draft', admin_note: null }).eq('id', report.id); reload(); onClose(); };

  const F = facts;
  return (
    <div className="card" style={{ border: '2px solid var(--navy)' }}>
      <Msg msg={msg} />
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0 }}>Report: {student.name}</h3>
        <button className="small ghost" onClick={onClose}>Close</button>
      </div>
      <div className="muted">{label}</div>
      {cls.level && !conv && <div className="muted" style={{ marginTop: 6 }}>Level studied: <b>{cls.level}</b></div>}
      {!isAdmin && report?.admin_note && report.status === 'draft' && <div className="card" style={{ background: '#fff7e6' }}><b>Returned by the administration:</b><p style={{ whiteSpace: 'pre-wrap' }} dir="auto">{report.admin_note}</p></div>}
      {F && (
        <div className="chips" style={{ margin: '10px 0' }}>
          <span className="chip">Attended <b>{F.present}</b> of <b>{F.sessions_held}</b> sessions</span>
          {F.absent > 0 && <span className="chip">Absent <b>{F.absent}</b></span>}
          {F.excused > 0 && <span className="chip">Excused <b>{F.excused}</b></span>}
          <span className="chip">Assignments submitted <b>{F.tasks_submitted}</b> of <b>{F.tasks_total}</b></span>
          <span className="chip">Corrected <b>{F.tasks_corrected}</b></span>
        </div>
      )}
      {!ro && !conv && <label>Report type / نوع التقرير<select value={t} onChange={(e) => { setT(e.target.value); setR({}); }}>{Object.entries(TEMPLATES).filter(([k]) => k !== 'conversation').map(([k, v]) => <option key={k} value={k}>{v[0]} / {v[1]}</option>)}</select></label>}
      <h4 style={{ margin: '14px 0 4px' }}>Skills / المهارات</h4>
      {CRITERIA[t].map((c) => (
        <div key={c[0]} style={{ margin: '10px 0' }}>
          <div style={{ fontWeight: 600 }}>{c[1]} <span className="muted" dir="rtl" style={{ fontWeight: 400 }}>· {c[2]}</span></div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
            {SCALE.map((s, i) => <button type="button" disabled={ro} key={i} className={r[c[0]] === i + 1 ? 'small' : 'small ghost'} onClick={() => setR({ ...r, [c[0]]: i + 1 })}>{s[0]} / {s[1]}</button>)}
          </div>
        </div>
      ))}
      {conv ? <p className="muted" style={{ marginTop: 10 }}>Conversation course: no level is awarded. The report describes speaking and listening ability only.</p> : (
        <label style={{ marginTop: 10 }}>Level outcome{cls.level ? ` (${cls.level})` : ''} / نتيجة المستوى<select disabled={ro} value={outcome} onChange={(e) => { setOutcome(e.target.value); if (e.target.value !== 'achieved' && next === 'continue') setNext(''); }}><option value="">Choose…</option>{Object.entries(OUTCOME).map(([k, v]) => <option key={k} value={k}>{v[0]} / {v[1]}</option>)}</select></label>
      )}
      <label style={{ marginTop: 10 }}>Strengths / نقاط القوة<textarea rows={3} dir="auto" disabled={ro} value={strengths} onChange={(e) => setStrengths(e.target.value)} /></label>
      <label style={{ marginTop: 10 }}>Areas to improve / ما يحتاج إلى تحسين<textarea rows={3} dir="auto" disabled={ro} value={improve} onChange={(e) => setImprove(e.target.value)} /></label>
      <label style={{ marginTop: 10 }}>Recommended next step / الخطوة التالية المقترحة<select disabled={ro} value={next} onChange={(e) => setNext(e.target.value)}><option value="">Choose…</option>{Object.entries(NEXT).filter(([k]) => k !== 'practice' && !(k === 'continue' && (outcome === 'partial' || outcome === 'not_yet'))).map(([k, v]) => <option key={k} value={k}>{v[0]} / {v[1]}</option>)}</select></label>
      {next === 'extend' && (
        <div className="card" style={{ background: '#f4f8ff' }}>
          <label>Extra sessions recommended / عدد الحصص الإضافية<input type="number" min="1" max="60" disabled={ro} value={extN} onChange={(e) => setExtN(e.target.value)} /></label>
          {isAdmin ? <label style={{ marginTop: 8 }}>Extension decision / قرار التمديد<select value={extSt} onChange={(e) => setExtSt(e.target.value)}><option value="requested">Waiting for your decision</option><option value="approved">Approved</option><option value="declined">Declined</option></select></label> : <p className="muted">The extension goes to the administration for approval.</p>}
        </div>
      )}
      <label style={{ marginTop: 10 }}>Teacher's comment / تعليق المعلم<textarea rows={3} dir="auto" disabled={ro} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="A few sentences about this student" /></label>
      {isAdmin && (submitted || locked === false) && report && report.status !== 'draft' && <label style={{ marginTop: 10 }}>Note to the teacher (needed only to send it back) / ملاحظة للمعلم<textarea rows={2} dir="auto" value={adminNote} onChange={(e) => setAdminNote(e.target.value)} /></label>}
      <p style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {!ro && !isAdmin && <button className="ghost" disabled={busy} onClick={() => save('draft')}>Save draft</button>}
        {!ro && !isAdmin && <button disabled={busy} onClick={() => save('published')}>Send for review</button>}
        {isAdmin && !locked && <button className="ghost" disabled={busy} onClick={() => save(report ? report.status : 'draft')}>Save changes</button>}
        {isAdmin && !locked && <button disabled={busy} onClick={() => save('published')}>Approve and publish</button>}
        {isAdmin && submitted && <button className="ghost" onClick={sendBack}>Send back to the teacher</button>}
        {locked && <Link href={`/report/?id=${report.id}`}><button type="button">Open printable report</button></Link>}
        {locked && isAdmin && <button className="ghost" onClick={unpublish}>Unpublish to edit</button>}
      </p>
      {submitted && !isAdmin && <p className="muted">Sent for review. The administration will publish it or send it back with a note.</p>}
      {locked && !isAdmin && <p className="muted">Published {fmtDate(report.published_at)}. A published report is locked.</p>}
    </div>
  );
}

function Inner() {
  const L = useClassLabels();
  const [classes, setClasses] = useState([]);
  const [cid, setCid] = useState('');
  const [roster, setRoster] = useState([]);
  const [reports, setReports] = useState([]);
  const [edit, setEdit] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const loadClasses = useCallback(async () => {
    const [c, k, s, me] = await Promise.all([
      supabase.from('classes').select('id,status,course_id').order('id'),
      supabase.from('courses').select('id,name,level,total_sessions,course_type'),
      supabase.from('sessions').select('class_id').eq('status', 'held'),
      supabase.rpc('is_admin'),
    ]);
    const kc = Object.fromEntries((k.data || []).map((x) => [x.id, x]));
    const held = {}; (s.data || []).forEach((x) => { held[x.class_id] = (held[x.class_id] || 0) + 1; });
    setClasses((c.data || []).map((x) => ({ ...x, course_name: (kc[x.course_id] || {}).name, course_type: (kc[x.course_id] || {}).course_type, level: (kc[x.course_id] || {}).level || (((kc[x.course_id] || {}).name || '').match(/[ABC][12](–[ABC][12])?|Beginner|Intermediate|Advanced|Elementary/) || [''])[0], total: (kc[x.course_id] || {}).total_sessions, held: held[x.id] || 0 })));
    setIsAdmin(!!me.data);
  }, []);
  useEffect(() => { loadClasses(); }, [loadClasses]);
  useEffect(() => { if (!cid && classes.length) { const f = classes.find(isFinished) || classes[0]; setCid(f.id); } }, [classes, cid]);

  const loadRoster = useCallback(async () => {
    if (!cid) return;
    const [e, r] = await Promise.all([
      supabase.from('enrollments').select('student_id').eq('class_id', cid),
      supabase.from('student_reports').select('*').eq('class_id', cid),
    ]);
    const ids = (e.data || []).map((x) => x.student_id);
    const st = ids.length ? await supabase.from('students').select('id,name').in('id', ids).order('name') : { data: [] };
    setRoster(st.data || []); setReports(r.data || []); setEdit(null);
  }, [cid]);
  useEffect(() => { loadRoster(); }, [loadRoster]);

  const cls = classes.find((c) => c.id === cid);
  const done = isFinished(cls);
  const repOf = (sid) => reports.find((x) => x.student_id === sid);

  return (
    <>
      <div className="tabs">
        {classes.map((c) => <button key={c.id} className={cid === c.id ? 'on' : ''} onClick={() => setCid(c.id)}>{L(c.id)}{isFinished(c) ? '' : ` (${c.held}/${c.total || '?'})`}</button>)}
      </div>
      {cls && !done && !isAdmin && <div className="card muted">This course is still running ({cls.held} of {cls.total} sessions). The report opens when the last session is done.</div>}
      {cls && (done || isAdmin) && (
        <div className="stack">
          {roster.length === 0 && <div className="card muted">No students in this class.</div>}
          {roster.map((s) => {
            const rep = repOf(s.id);
            const open = edit === s.id;
            return (
              <div key={s.id}>
                <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <div><b>{s.name}</b> <span className={`pill ${rep?.status === 'published' ? 'completed' : rep ? 'active' : ''}`}>{rep?.status === 'published' ? 'Published' : rep?.status === 'submitted' ? 'Waiting for review' : rep?.admin_note ? 'Returned' : rep ? 'Draft' : 'Not started'}</span></div>
                  <button className="small" onClick={() => setEdit(open ? null : s.id)}>{open ? 'Close' : rep?.status === 'published' || (rep?.status === 'submitted' && !isAdmin) ? 'View' : rep?.status === 'submitted' ? 'Review' : rep ? 'Continue' : 'Write report'}</button>
                </div>
                {open && <Editor cls={cls} student={s} report={rep} isAdmin={isAdmin} label={L(cls.id)} onClose={() => setEdit(null)} reload={loadRoster} />}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

export default function Reports() {
  return (
    <Shell title="Student reports" subtitle="End-of-course report for each student" roles={ROLES}>
      <Inner />
    </Shell>
  );
}
