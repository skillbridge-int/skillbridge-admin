'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import Shell from '../../components/Shell';
import Statement from '../../components/Statement';
import { supabase, BASE } from '../../lib/supabase';
import { CERT_CSS as CSS, FONTS_URL } from '../../lib/certcss';

// Students ('parent' is their account role) may print only the statement of attendance, once it is issued.
const ROLES = ['admin', 'coordinator', 'parent'];
const VERIFY_BASE = 'https://skillbridge-int.github.io/skillbridge-site/verify.html';
const FOUNDER = { en: 'Abdulrahman Sharif', role_en: 'Founder & CEO', role_ar: 'المؤسس' };
const nameSize = (n) => { const l = (n || '').length; return l <= 22 ? 34.7 : l <= 28 ? 29 : l <= 36 ? 24 : 20; };
const courseSize = (n) => { const l = (n || '').length; return l <= 36 ? 26 : l <= 46 ? 21 : 17; };

function Inner() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);
  const [qr, setQr] = useState('');

  useEffect(() => {
    const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = FONTS_URL;
    document.head.appendChild(l);
    (async () => {
      const q = new URLSearchParams(window.location.search); const sid = q.get('s'), cid = q.get('c');
      if (!sid || !cid) return setErr('Open this page from the Students list (Print certificate).');
      const ce = await supabase.from('certificates').select('*').eq('student_id', sid).eq('class_id', cid).maybeSingle();
      if (!ce.data || ce.data.status !== 'issued') return setErr('This certificate has not been issued (or it was cancelled).');
      const [s, c] = await Promise.all([supabase.from('students').select('name').eq('id', sid).single(), supabase.from('classes').select('course_id,teacher_id').eq('id', cid).single()]);
      const [co, t] = await Promise.all([supabase.from('courses').select('name,title_ar,level,total_sessions,session_minutes,course_type').eq('id', c.data.course_id).single(), supabase.from('teachers').select('name,name_ar').eq('id', c.data.teacher_id).single()]);
      const url = `${VERIFY_BASE}?ref=${encodeURIComponent(ce.data.certificate_no)}&code=${encodeURIComponent(ce.data.verify_code)}`;
      setQr(await QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' }));
      const me = (await supabase.auth.getUser()).data.user;
      const role = (await supabase.from('profiles').select('role').eq('id', me.id).single()).data?.role;
      if (role === 'parent' && co.data.course_type !== 'conversation') return setErr('This certificate is printed by the SkillBridge administration.');
      // Conversation courses get the Statement of Attendance instead of the completion certificate.
      let marks = null;
      if (co.data.course_type === 'conversation') {
        const se = await supabase.from('sessions').select('id,session_date').eq('class_id', cid).order('session_date').order('session_no');
        const at = await supabase.from('attendance').select('session_id,state').eq('student_id', sid).in('session_id', (se.data || []).map((x) => x.id));
        if (se.error || at.error) throw new Error((se.error || at.error).message);
        const state = Object.fromEntries(at.data.map((x) => [x.session_id, x.state]));
        marks = se.data.filter((x) => state[x.id]).map((x) => ({ date: x.session_date, present: ['present', 'late'].includes(state[x.id]) }));
        if (!marks.length) throw new Error('No attendance is recorded for this student.');
      }
      setData({ ce: ce.data, student: s.data, course: co.data, teacher: t.data, marks, role });
    })().catch((e) => setErr(e.message));
  }, []);

  if (err) return <div className="card"><p>{err}</p></div>;
  if (!data) return <div className="card muted">Preparing the certificate…</div>;
  const { ce, student, course, teacher, marks, role } = data;
  const hours = Math.round((course.total_sessions * course.session_minutes) / 6) / 10;
  const courseTitle = `${course.name}${course.level ? ` · ${course.level}` : ''}`;
  const date = new Date(ce.issued_on + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <>
      <style>{CSS}</style>
      <div className="noprint card" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <button onClick={() => window.print()}>Print / save as PDF</button>
        {role === 'parent' && <a href={`${BASE}/parent/`}>Back to my learning</a>}
        <span className="muted">In the print window choose “Save as PDF” or your printer, paper A4, portrait, and turn on “Background graphics”.</span>
      </div>
      <div className="certwrap"><div className="certzoom">{marks ? <div className="cert" style={{ background: '#fff' }}><Statement student={student} course={course} issuedOn={ce.issued_on} marks={marks} base={BASE} /></div> : <div className="cert"><div className="stage">
        <img className="bg" src={`${BASE}/cert-bg.jpg`} alt="" />
        <svg className="arc" viewBox="0 0 794 420"><path id="certarc" d="M97 418.6 A345 345 0 0 1 697 418.6" fill="none" /><text><textPath href="#certarc" startOffset="50%" textAnchor="middle">CERTIFICATE</textPath></text></svg>
        <div className="t oc">OF COMPLETION</div>
        <div className="t ar a1">شهادة إتمام دورة</div>
        <div className="t it c1">this is to certify that</div>
        <div className="t ar a2">يشهد مركز جسر المهارة للتدريب والاستشارات بأن</div>
        <div className="t name" dir="auto" style={{ fontSize: nameSize(student.name) }}>{student.name}</div>
        <div className="t it c2">has successfully completed the course</div>
        <div className="t ar a3">قد أتمّ بنجاح دورة</div>
        <div className="t course" style={{ fontSize: courseSize(courseTitle), fontFamily: "'Arimo',Arial,sans-serif" }}>{courseTitle}</div>
        {course.title_ar && <div className="t ar a4">{course.title_ar}</div>}
        <div className="t facts">{course.total_sessions} sessions · {hours} hours &nbsp;·&nbsp; Issued on {date}</div>
        <div className="sg" style={{ left: 89 }}><b>{teacher.name.toUpperCase()}</b><i>Course teacher · <span>معلم الدورة</span></i></div>
        <div className="sg" style={{ left: 493 }}><b>{FOUNDER.en.toUpperCase()}</b><i>{FOUNDER.role_en} · <span>{FOUNDER.role_ar}</span></i></div>
        <div className="sb">SB</div>
        <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} />
        <div className="ver"><span>Reference · <em>رقم الشهادة</em></span><span>{ce.certificate_no}</span><span>Verification code · <em>رمز التحقق</em></span><span>{ce.verify_code}</span></div>
      </div></div>}</div></div>
    </>
  );
}

export default function Certificate() {
  return <Shell title="Certificate" subtitle="Print preview" roles={ROLES}><Inner /></Shell>;
}
