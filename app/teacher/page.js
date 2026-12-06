'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Shell, { Kpi, useAuth } from '../../components/Shell';
import { supabase, money, today } from '../../lib/supabase';
import { useClassLabels } from '../../lib/labels';

const ROLES = ['teacher'];

function Inner() {
  const { name } = useAuth();
  const L = useClassLabels();
  const [classes, setClasses] = useState([]);
  const [rosters, setRosters] = useState({});
  const [sessions, setSessions] = useState([]);
  const [earn, setEarn] = useState([]);
  const [bal, setBal] = useState(null);
  const [payouts, setPayouts] = useState([]);
  const [certOpen, setCertOpen] = useState(null);
  const [certRows, setCertRows] = useState([]);
  const [certMsg, setCertMsg] = useState(null);
  const [waiting, setWaiting] = useState([]);
  const openCerts = async (cid) => {
    if (certOpen === cid) return setCertOpen(null);
    setCertMsg(null); setCertOpen(cid);
    const r = await supabase.rpc('teacher_cert_roster', { cid }); setCertRows(r.data || []);
  };
  const decide = async (cid, row, approve) => {
    let note = null;
    if (approve) { note = prompt(`Recommend ${row.name} for the certificate. Add a short note (optional):`, ''); if (note === null) return; }
    else { note = prompt(`Why is ${row.name} not entitled to the certificate? (required)`); if (!note || !note.trim()) return; }
    const { error } = await supabase.rpc('teacher_decide_certificate', { p_student: row.student_id, p_class: cid, p_approve: approve, p_note: note });
    if (error) return setCertMsg({ type: 'err', text: error.message });
    setCertMsg({ type: 'ok', text: approve ? `${row.name} is recommended. The admin will now review it.` : `${row.name} is marked as not entitled.` });
    const r = await supabase.rpc('teacher_cert_roster', { cid }); setCertRows(r.data || []);
  };
  const certLabel = (st) => ({ pending_admin: 'You approved · waiting for the admin', issued: 'Certificate issued', declined: 'Not approved' }[st] || 'Not decided yet');

  useEffect(() => {
    (async () => {
      const [c, s, e, b, p, k] = await Promise.all([
        supabase.from('classes').select('id,course_id,status,start_date').order('id'),
        supabase.from('sessions').select('class_id,session_no,session_date,status'),
        supabase.rpc('my_earnings'),
        supabase.rpc('my_balance'),
        supabase.from('teacher_payouts').select('*').order('paid_on', { ascending: false, nullsFirst: false }),
        supabase.from('courses').select('id,name,total_sessions'),
      ]);
      const courses = Object.fromEntries((k.data || []).map((x) => [x.id, x]));
      setClasses((c.data || []).map((x) => ({ ...x, course: courses[x.course_id] })));
      setSessions(s.data || []); setEarn(e.data || []); setBal((b.data || [])[0] || null); setPayouts(p.data || []);
      const r = {};
      await Promise.all((c.data || []).filter((x) => x.status === 'active').map(async (x) => { const rr = await supabase.rpc('roster_of', { cid: x.id }); r[x.id] = rr.data || []; }));
      setRosters(r);
      const [sb, tk] = await Promise.all([supabase.from('task_submissions').select('task_id,student_id,submitted_at,status').eq('status', 'submitted').order('submitted_at'), supabase.from('tasks').select('id,title,class_id')]);
      const tmap = Object.fromEntries((tk.data || []).map((x) => [x.id, x]));
      const names = {}; await Promise.all(Object.keys(tmap).map((id) => tmap[id].class_id).filter((v, i, a) => a.indexOf(v) === i).map(async (cid) => { if (!r[cid]) { const rr = await supabase.rpc('roster_of', { cid }); r[cid] = rr.data || []; } (r[cid] || []).forEach((x) => { names[x.student_id] = x.name; }); }));
      Object.values(r).flat().forEach((x) => { names[x.student_id] = x.name; });
      setWaiting((sb.data || []).map((x) => ({ ...x, title: tmap[x.task_id]?.title, class_id: tmap[x.task_id]?.class_id, name: names[x.student_id] || x.student_id })));
    })();
  }, []);

  const month = today().slice(0, 7);
  const heldThisMonth = sessions.filter((s) => s.status === 'held' && String(s.session_date).startsWith(month)).length;
  const earnedThisMonth = earn.filter((x) => String(x.month).startsWith(month)).reduce((a, x) => a + Number(x.teacher_due), 0);
  const held = (id) => sessions.filter((s) => s.class_id === id && s.status === 'held').length;

  return (
    <>
      <div className="grid">
        <Kpi icon="classes" label="Active classes" value={classes.filter((c) => c.status === 'active').length} />
        <Kpi icon="sessions" label="Sessions held this month" value={heldThisMonth} />
        <Kpi icon="payments" label="Earned this month (LYD)" value={money(earnedThisMonth)} tone="ok" />
        <Kpi icon="payments" label="Balance to be paid to you (LYD)" value={money(bal?.balance || 0)} hint={bal ? `Earned ${money(bal.total_due)} · Paid ${money(bal.total_paid)}` : ''} />
      </div>
      <div className="card" style={{ marginBottom: 16, border: waiting.length ? '2px solid var(--blue2)' : undefined }}>
        <h2>Work waiting for your correction {waiting.length > 0 && <span className="pill active">{waiting.length}</span>}</h2>
        {waiting.length === 0 ? <p className="muted" style={{ margin: 0 }}>Nothing waiting. When a student submits work for a task, it appears here.</p> :
          <div className="scroll"><table>
            <thead><tr><th>Student</th><th>Task</th><th>Class</th><th>Sent</th><th /></tr></thead>
            <tbody>{waiting.map((w) => <tr key={w.task_id + w.student_id}><td><b>{w.name}</b></td><td>{w.title}</td><td>{L(w.class_id)}</td><td>{new Date(w.submitted_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td><Link href={`/posts/?task=${w.task_id}`}><button className="small">Correct</button></Link></td></tr>)}</tbody>
          </table></div>}
      </div>
      <p><Link href="/log/"><button>+ Log a session</button></Link></p>
      <div className="two">
        {classes.map((c) => {
          const h = held(c.id), tot = c.course?.total_sessions || 12, pct = Math.round(100 * Math.min(h, tot) / tot);
          return (
            <div className="card classcard" key={c.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><h3>{L(c.id)}</h3><span className={`pill ${c.status}`}>{c.status}</span></div>
              <div className="muted">{c.id}</div>
              <div><span className="bar" style={{ width: 180 }}><i style={{ width: `${pct}%` }} /></span> {h}/{tot} sessions · {pct}%</div>
              {c.status === 'active' && <div className="chips">{(rosters[c.id] || []).map((r) => <span key={r.student_id} className="chip">{r.name}</span>)}</div>}
              <div><button className="small" style={{ background: certOpen === c.id ? 'var(--navy)' : 'var(--card)', color: certOpen === c.id ? '#fff' : 'var(--blue2)', border: '2px solid var(--blue2)', fontWeight: 700 }} onClick={() => openCerts(c.id)}>{certOpen === c.id ? 'Hide certificates' : '🎓 Certificates'}</button></div>
              {certOpen === c.id && <div style={{ display: 'grid', gap: 8, marginTop: 6, border: '2px solid var(--blue2)', borderRadius: 12, padding: 12, background: 'rgba(30,149,233,.06)' }}>
                {certMsg && <div className={`msg ${certMsg.type}`}>{certMsg.text}</div>}
                <p className="muted" style={{ margin: 0 }}>Confirm which students deserve a certificate from the academic side (attendance, progress, results). The admin then approves it administratively.</p>
                {certRows.length === 0 && <div className="muted">No students in this class.</div>}
                {certRows.map((r) => (
                  <div key={r.student_id} style={{ borderTop: '1px solid var(--line)', paddingTop: 8 }}>
                    <b>{r.name}</b> <small className="muted">· attended {r.attended} · absent {r.absences} of {r.held} sessions held</small>
                    <div><span className={`pill ${r.cert_status === 'issued' ? 'completed' : r.cert_status === 'declined' ? 'unpaid' : 'active'}`}>{certLabel(r.cert_status)}</span>{r.certificate_no && <small className="muted"> {r.certificate_no}</small>}</div>
                    {r.cert_status === 'declined' && r.admin_note && <div className="muted" style={{ fontSize: 12 }}>Admin: {r.admin_note}</div>}
                    {r.cert_status !== 'issued' && <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                      {r.cert_status !== 'pending_admin' && <button className="small" onClick={() => decide(c.id, r, true)}>Entitled to a certificate</button>}
                      {r.cert_status !== 'declined' && <button className="small ghost" onClick={() => decide(c.id, r, false)}>Not entitled</button>}
                    </div>}
                  </div>))}
              </div>}
            </div>
          );
        })}
      </div>
      <div className="card" style={{ marginBottom: 16 }}>
        <h2>My earnings by month</h2>
        <div className="scroll"><table>
          <thead><tr><th>Month</th><th>Class</th><th>Sessions held</th><th>Paying students</th><th className="right">My fee (LYD)</th></tr></thead>
          <tbody>{earn.length === 0 && <tr><td colSpan="5" className="muted">No earnings yet.</td></tr>}
            {earn.map((x, i) => <tr key={i}><td>{String(x.month).slice(0, 7)}</td><td>{L(x.class_id)}</td><td>{x.sessions_held}</td><td>{x.students}</td><td className="right"><b>{money(x.teacher_due)}</b></td></tr>)}</tbody>
        </table></div>
        <p className="muted" style={{ marginBottom: 0 }}>Fees are calculated from the sessions you held in your own classes.</p>
      </div>
      {payouts.length > 0 && (
        <div className="card"><h2>Payments received</h2>
          <div className="scroll"><table>
            <thead><tr><th>Date</th><th>For month</th><th className="right">Amount (LYD)</th></tr></thead>
            <tbody>{payouts.map((p) => <tr key={p.id}><td>{p.paid_on || '—'}</td><td>{String(p.month).slice(0, 7)}</td><td className="right">{money(p.amount)}</td></tr>)}</tbody>
          </table></div></div>
      )}
    </>
  );
}

export default function TeacherHome() {
  return (
    <Shell title="My overview" subtitle="Your classes, sessions and fees" roles={ROLES}>
      <Inner />
    </Shell>
  );
}
