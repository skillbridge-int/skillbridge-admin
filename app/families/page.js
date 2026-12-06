'use client';
import { useEffect, useState, useCallback } from 'react';
import Shell, { Msg, useAuth } from '../../components/Shell';
import { supabase, BASE } from '../../lib/supabase';

const ROLES = ['admin', 'coordinator'];

function Inner() {
  const me = useAuth();
  const [students, setStudents] = useState([]);
  const [codes, setCodes] = useState([]);
  const [logins, setLogins] = useState([]);
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState(null);

  const load = useCallback(async () => {
    const [s, c, l] = await Promise.all([
      supabase.from('students').select('id,name,status').order('id'),
      supabase.from('invite_codes').select('*').eq('active', true),
      supabase.rpc('admin_family_logins'),
    ]);
    setStudents(s.data || []); setCodes(c.data || []); setLogins(l.data || []);
  }, []);
  useEffect(() => { load(); }, [load]);

  const site = () => (typeof window !== 'undefined' ? `${window.location.origin}${BASE}/register/` : '');
  const make = async (id, fresh) => {
    setMsg(null);
    if (fresh && !confirm('Make a new code? The old code stops working (people already linked stay linked).')) return;
    const { error } = await supabase.rpc('admin_make_invite', { p_student: id, p_new: !!fresh });
    if (error) return setMsg({ type: 'err', text: error.message });
    load();
  };
  const copy = async (st, code) => {
    const text = `Hello! To follow ${st.name}'s classes, tasks and announcements at SkillBridge International:\n1. Open ${site()}\n2. Create your account with this invite code: ${code}\n`;
    try { await navigator.clipboard.writeText(text); setMsg({ type: 'ok', text: 'Message copied. Paste it into WhatsApp or SMS.' }); } catch { prompt('Copy this message:', text); }
  };
  const [fresh, setFresh] = useState(null);
  const [tchs, setTchs] = useState([]);
  const [staff, setStaff] = useState([]);
  const loadT = useCallback(async () => {
    if (me.role !== 'admin') return;
    const [t, st] = await Promise.all([supabase.from('teachers').select('id,name,status').order('id'), supabase.rpc('admin_list_staff')]);
    setTchs(t.data || []); setStaff((st.data || []).filter((x) => x.role === 'teacher'));
  }, [me.role]);
  useEffect(() => { loadT(); }, [loadT]);
  const teacherLogin = async (t, reset) => {
    setMsg(null);
    if (reset && !confirm(`Make a new password for ${t.name}? The old password stops working.`)) return;
    const { data, error } = await supabase.rpc('admin_teacher_login', { p_teacher: t.id, p_reset: !!reset });
    if (error) return setMsg({ type: 'err', text: error.message });
    if (data.exists) return setMsg({ type: 'err', text: `${data.email} already exists. Use "New password" to give ${t.name} a new one.` });
    setFresh({ student: t.name, email: data.email, password: data.password, teacher: true }); loadT();
  };
  const loginFor = (st) => `${st.id.toLowerCase().replace('-', '')}@skillbridge-int.com`;
  const makeLogin = async (st, reset) => {
    setMsg(null);
    if (reset && !confirm(`Make a new password for ${st.name}? The old password stops working.`)) return;
    const { data, error } = await supabase.rpc('admin_student_login', { p_student: st.id, p_reset: !!reset });
    if (error) return setMsg({ type: 'err', text: error.message });
    if (data.exists) return setMsg({ type: 'err', text: `${data.email} already exists. Use "New password" to give ${st.name} a new one.` });
    setFresh({ student: st.name, email: data.email, password: data.password });
    load();
  };
  const copyLogin = async () => {
    const text = `Hello! ${fresh.teacher ? `${fresh.student}, your login for the SkillBridge International teacher portal` : `${fresh.student}'s login for the SkillBridge International student portal`}:\n1. Open ${site().replace('/register/', '/login/')}\n2. Email: ${fresh.email}\n3. Password: ${fresh.password}\n`;
    try { await navigator.clipboard.writeText(text); setMsg({ type: 'ok', text: 'Login message copied. Paste it into WhatsApp or SMS.' }); } catch { prompt('Copy this message:', text); }
  };
  const unlink = async (l) => {
    if (!confirm(`Remove ${l.email}'s access to ${l.student_name}?`)) return;
    const { error } = await supabase.from('guardian_students').delete().eq('profile_id', l.profile_id).eq('student_id', l.student_id);
    if (error) return setMsg({ type: 'err', text: error.message });
    load();
  };

  const shown = students.filter((s) => (s.id + s.name).toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <Msg msg={msg} />
      {fresh && <div className="card" style={{ borderColor: '#16a34a' }}>
        <b>Login for {fresh.student}</b>
        <p style={{ margin: '8px 0' }}>Email: <span className="codebox">{fresh.email}</span> &nbsp; Password: <span className="codebox">{fresh.password}</span></p>
        <p className="muted" style={{ margin: '0 0 10px' }}>The password is shown only now. Copy the message and send it to the student, parent or teacher. This email address only works for signing in; it cannot receive messages.</p>
        <button className="small" onClick={copyLogin}>Copy login message</button> <button className="small ghost" onClick={() => setFresh(null)}>Close</button>
      </div>}
      {me.role === 'admin' && <div className="card">
        <h2 style={{ marginTop: 0 }}>Teachers</h2>
        <p className="muted" style={{ marginTop: -6 }}>Press <b>Create login</b> to give a teacher a ready login on skillbridge-int.com with a password. The teacher then sees their classes, logs sessions and recommends students for certificates.</p>
        <div className="scroll"><table>
          <thead><tr><th>Teacher</th><th>Logins</th><th></th></tr></thead>
          <tbody>{tchs.map((t) => {
            const ls = staff.filter((x) => x.teacher_id === t.id), gen = ls.find((x) => String(x.email).endsWith('@skillbridge-int.com'));
            return <tr key={t.id}><td>{t.id} · {t.name}</td>
              <td>{ls.length === 0 ? <span className="muted">none yet</span> : ls.map((l) => <div key={l.profile_id}><small className="muted">{l.email}</small></div>)}</td>
              <td style={{ whiteSpace: 'nowrap' }}>{gen ? <button className="small ghost" onClick={() => teacherLogin(t, true)}>New password</button> : <button className="small" onClick={() => teacherLogin(t)}>Create login</button>}</td></tr>;
          })}</tbody>
        </table></div>
      </div>}
      <div className="card">
        <p className="muted" style={{ marginTop: 0 }}>Quick way: press <b>Create login</b> and SkillBridge makes a ready login for the student (an address on skillbridge-int.com and a password). The older way still works: give an invite code and let them register themselves. Give each student (or parent) an invite code. They open the registration page, create their own login and enter the code. One code can be used by up to 3 logins, for example both parents. For Kids classes, give the code to the parent.</p>
        <input placeholder="Search student…" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 320 }} />
      </div>
      <div className="card"><div className="scroll"><table>
        <thead><tr><th>ID</th><th>Student</th><th>Invite code</th><th>Logins linked</th><th /></tr></thead>
        <tbody>{shown.map((s) => {
          const c = codes.find((x) => x.student_id === s.id);
          const ls = logins.filter((l) => l.student_id === s.id);
          return (
            <tr key={s.id}>
              <td>{s.id}</td><td>{s.name}</td>
              <td>{c ? <><span className="codebox">{c.code}</span> <small className="muted">{c.uses}/{c.max_uses} used</small></> : <span className="muted">—</span>}</td>
              <td>{ls.length === 0 ? <span className="muted">none yet</span> : ls.map((l) => (
                <div key={l.profile_id}>{l.full_name || l.email} <small className="muted">{l.email}</small>{me.role === 'admin' && <> <button className="small danger" onClick={() => unlink(l)}>Remove</button></>}</div>))}</td>
              <td style={{ whiteSpace: 'nowrap' }}>
                {ls.some((l) => l.email === loginFor(s))
                  ? <><button className="small ghost" onClick={() => makeLogin(s, true)}>New password</button> </>
                  : <><button className="small" onClick={() => makeLogin(s)}>Create login</button> </>}
                {!c && <button className="small ghost" onClick={() => make(s.id)}>Create code</button>}
                {c && <><button className="small" onClick={() => copy(s, c.code)}>Copy message</button> <button className="small ghost" onClick={() => make(s.id, true)}>New code</button></>}
              </td>
            </tr>
          );
        })}</tbody>
      </table></div></div>
    </>
  );
}

export default function Families() {
  return (
    <Shell title="Access" subtitle="Invite students and parents to see classes, tasks and announcements" roles={ROLES}>
      <Inner />
    </Shell>
  );
}
