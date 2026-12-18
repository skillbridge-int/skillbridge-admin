'use client';
import { useEffect, useState, useCallback } from 'react';
import Shell, { Msg } from '../../components/Shell';
import { supabase } from '../../lib/supabase';
import { useClassLabels } from '../../lib/labels';
import { TEACHER_Q, COURSE_Q, CENTER_Q, REC, qText } from '../../lib/evalq';

const ROLES = ['admin'];

function Card({ ev, L, who, teacher, reload }) {
  const [liked, setLiked] = useState(ev.liked_shown ?? ev.liked ?? '');
  const [improve, setImprove] = useState(ev.improve_shown ?? ev.improve ?? '');
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState(null);
  const sendBack = async () => {
    if (!note.trim()) return setMsg({ type: 'err', text: 'Write what the student should correct.' });
    const { error } = await supabase.from('evaluations').update({ status: 'returned', return_note: note.trim() }).eq('id', ev.id);
    if (error) return setMsg({ type: 'err', text: error.message });
    reload();
  };
  const set = async (status) => {
    const { error } = await supabase.from('evaluations').update({
      status, liked_shown: liked.trim() || null, improve_shown: improve.trim() || null, reviewed_at: new Date().toISOString(),
    }).eq('id', ev.id);
    if (error) return setMsg({ type: 'err', text: error.message });
    reload();
  };
  const line = (list) => list.map((q) => <span className="chip" key={q[0]}>{qText(q, 'en').replace(/\.$/, '')}: <b>{ev.ratings[q[0]] ?? '–'}</b></span>);
  return (
    <div className="card">
      <Msg msg={msg} />
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0 }}>{L(ev.class_id)} · teacher {teacher || '—'}</h3>
        <span className={`pill ${ev.status === 'approved' ? 'completed' : ev.status === 'hidden' ? 'unpaid' : 'active'}`}>{ev.status === 'returned' ? 'returned to student' : ev.status}</span>
      </div>
      <div className="muted">From: <b>{who}</b> · {new Date(ev.created_at).toLocaleDateString()} · language {ev.lang === 'ar' ? 'Arabic' : 'English'}</div>
      <p style={{ margin: '8px 0 2px' }}><b>Teacher</b></p><div className="chips">{line(TEACHER_Q)}{ev.recommend && <span className="chip">Recommends: <b>{REC[ev.recommend][0]}</b></span>}</div>
      <p style={{ margin: '8px 0 2px' }}><b>Course</b></p><div className="chips">{line(COURSE_Q)}</div>
      <p style={{ margin: '8px 0 2px' }}><b>Center</b> (the teacher never sees this)</p><div className="chips">{line(CENTER_Q)}</div>
      {ev.center_only && <p style={{ whiteSpace: 'pre-wrap' }}><b>To the center only:</b> {ev.center_only}</p>}
      <p className="muted" style={{ margin: '10px 0 2px' }}>Comments that the teacher will see. Edit them first if they reveal who wrote them.</p>
      <label>Liked<textarea rows={2} dir="auto" value={liked} onChange={(e) => setLiked(e.target.value)} /></label>
      <label>To improve<textarea rows={2} dir="auto" value={improve} onChange={(e) => setImprove(e.target.value)} /></label>
      {ev.status === 'returned' && <p className="muted"><b>Waiting for the student to correct:</b> {ev.return_note}</p>}
      {ev.status !== 'returned' && <label>Something to correct? Write it for the student (the review goes back to them to edit)<textarea rows={2} dir="auto" value={note} onChange={(e) => setNote(e.target.value)} /></label>}
      <p style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {ev.status !== 'returned' && <button className="ghost" onClick={sendBack}>Send back to the student</button>}
        <button onClick={() => set('approved')}>{ev.status === 'approved' ? 'Save changes' : 'Approve and show to teacher'}</button>
        {ev.status !== 'hidden' && <button className="ghost" onClick={() => set('hidden')}>Hide from teacher</button>}
      </p>
    </div>
  );
}

function Inner() {
  const L = useClassLabels();
  const [rows, setRows] = useState([]);
  const [names, setNames] = useState({});
  const [teachers, setTeachers] = useState({});
  const [f, setF] = useState('pending');
  const load = useCallback(async () => {
    const [e, s, c, t] = await Promise.all([
      supabase.from('evaluations').select('*').order('created_at', { ascending: false }),
      supabase.from('students').select('id,name'),
      supabase.from('classes').select('id,teacher_id'),
      supabase.from('teachers').select('id,name'),
    ]);
    const tn = Object.fromEntries((t.data || []).map((x) => [x.id, x.name]));
    setRows(e.data || []);
    setNames(Object.fromEntries((s.data || []).map((x) => [x.id, x.name])));
    setTeachers(Object.fromEntries((c.data || []).map((x) => [x.id, tn[x.teacher_id]])));
  }, []);
  useEffect(() => { load(); }, [load]);
  const n = (st) => rows.filter((r) => r.status === st).length;
  const shown = rows.filter((r) => f === 'all' || r.status === f);
  return (
    <>
      <div className="tabs">
        {[['pending', `Waiting for review (${n('pending')})`], ['approved', `Shown to teacher (${n('approved')})`], ['returned', `With the student (${n('returned')})`], ['hidden', `Hidden (${n('hidden')})`], ['all', 'All']].map(([k, l]) => <button key={k} className={f === k ? 'on' : ''} onClick={() => setF(k)}>{l}</button>)}
      </div>
      <div className="stack">
        {shown.length === 0 && <div className="card muted">Nothing here. Reviews appear when students finish a course and send the form.</div>}
        {shown.map((ev) => <Card key={ev.id + ev.status + (ev.reviewed_at || '')} ev={ev} L={L} who={names[ev.student_id] || ev.student_id} teacher={teachers[ev.class_id]} reload={load} />)}
      </div>
    </>
  );
}

export default function Reviews() {
  return (
    <Shell title="Student reviews" subtitle="Read each review, then decide what the teacher sees" roles={ROLES}>
      <Inner />
    </Shell>
  );
}
