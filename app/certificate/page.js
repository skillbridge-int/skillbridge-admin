'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import Shell from '../../components/Shell';
import { supabase, BASE } from '../../lib/supabase';
import { CERT_CSS as CSS, FONTS_URL } from '../../lib/certcss';

const ROLES = ['admin', 'coordinator'];
const VERIFY_BASE = 'https://skillbridge-int.github.io/skillbridge-site/verify.html';
const FOUNDER = { en: 'Abdulrahman Sharif', role_en: 'Founder and CEO', role_ar: 'المؤسس والرئيس التنفيذي' };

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
      const [co, t] = await Promise.all([supabase.from('courses').select('name,title_ar,level,total_sessions,session_minutes').eq('id', c.data.course_id).single(), supabase.from('teachers').select('name,name_ar').eq('id', c.data.teacher_id).single()]);
      const url = `${VERIFY_BASE}?ref=${encodeURIComponent(ce.data.certificate_no)}&code=${encodeURIComponent(ce.data.verify_code)}`;
      setQr(await QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' }));
      setData({ ce: ce.data, student: s.data, course: co.data, teacher: t.data });
    })().catch((e) => setErr(e.message));
  }, []);

  if (err) return <div className="card"><p>{err}</p></div>;
  if (!data) return <div className="card muted">Preparing the certificate…</div>;
  const { ce, student, course, teacher } = data;
  const hours = Math.round((course.total_sessions * course.session_minutes) / 6) / 10;
  const date = new Date(ce.issued_on + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <>
      <style>{CSS}</style>
      <div className="noprint card" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <button onClick={() => window.print()}>Print / save as PDF</button>
        <span className="muted">In the print window choose “Save as PDF” or your printer, paper A4, landscape, and turn on “Background graphics”.</span>
      </div>
      <div className="certwrap"><div className="certzoom"><div className="cert">
        <div className="head"><img src={`${BASE}/logo-cert.png`} alt="" /></div>
        <h1>Certificate of Completion</h1>
        <div className="t2 ar">شهادة إتمام دورة</div>
        <p className="mid">This is to certify that <span className="ar">تشهد شركة جسر المهارة للتدريب والاستشارات بأن</span></p>
        <div className="name" dir="auto">{student.name}</div><div className="line" />
        <p className="done">has successfully completed the course <span className="ar">قد أتمّ بنجاح دورة</span></p>
        <div className="course">{course.name}{course.level ? ` · ${course.level}` : ''}</div>
        {course.title_ar && <div className="coursear ar">{course.title_ar}</div>}
        <div className="facts"><b>{course.total_sessions} sessions · {hours} hours</b> &nbsp;·&nbsp; Issued on <b>{date}</b></div>
        <div className="sign">
          <div className="s"><div className="ln"><b>{teacher.name}</b><i>Course teacher <span className="ar">· معلم الدورة</span></i></div></div>
          <div className="seal"><div className="disc" /><div className="ring" /><div className="sb">SB</div></div>
          <div className="s"><div className="ln"><b>{FOUNDER.en}</b><i>{FOUNDER.role_en} <span className="ar">· {FOUNDER.role_ar}</span></i></div></div>
        </div>
        <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} />
        <div className="ver"><span>Reference · رقم الشهادة</span><b>{ce.certificate_no}</b><span>Verification code · رمز التحقق</span><b>{ce.verify_code}</b></div>
      </div></div></div>
    </>
  );
}

export default function Certificate() {
  return <Shell title="Certificate" subtitle="Print preview" roles={ROLES}><Inner /></Shell>;
}
