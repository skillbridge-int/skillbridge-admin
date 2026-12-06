'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import Shell from '../../components/Shell';
import { supabase, BASE } from '../../lib/supabase';

const ROLES = ['admin', 'coordinator'];
const VERIFY_BASE = 'https://skillbridge-int.github.io/skillbridge-site/verify.html';
const FOUNDER = { en: 'Abdulrahman Sharif', role_en: 'Founder and CEO', role_ar: 'المؤسس والرئيس التنفيذي' };

const CSS = `
.cert{width:297mm;height:210mm;background:#fbfbf9;font-family:'IBM Plex Sans',sans-serif;color:#10264d;position:relative;overflow:hidden;box-shadow:0 2px 18px rgba(0,0,0,.2)}
.cert *{box-sizing:border-box;margin:0;padding:0}
.cert .band{position:absolute;left:0;top:0;bottom:0;width:66mm;background:#0b2a5b;background-image:radial-gradient(rgba(255,255,255,.13) 1.1px,transparent 1.3px);background-size:5mm 5mm}
.cert .band img.lg{position:absolute;left:3mm;top:10mm;width:60mm;height:60mm}
.cert .qrbox{position:absolute;left:16mm;top:84mm;width:34mm;height:34mm;background:#fff;padding:2mm;border-radius:2mm}
.cert .qrbox svg{width:100%;height:100%;display:block}
.cert .scan{position:absolute;left:0;right:0;top:120mm;text-align:center;color:#cfe3ff;font-size:7.5pt;line-height:1.5}
.cert .refv{position:absolute;left:0;right:0;bottom:12mm;text-align:center;color:#cfe3ff;font-size:8pt;line-height:1.6}
.cert .refv b{display:block;font-size:13pt;font-weight:500;letter-spacing:.06em;color:#fff}
.cert .frame{position:absolute;left:76mm;top:10mm;right:10mm;bottom:10mm;border:.35mm solid #2d9cdb}
.cert .frame:after{content:"";position:absolute;inset:1.6mm;border:.15mm solid #b9d9f1}
.cert .in{position:absolute;left:76mm;right:10mm;top:10mm;bottom:10mm;padding:13mm 14mm 0;text-align:center}
.cert .t1{font-family:'Cormorant Garamond',serif;font-weight:600;font-size:34pt;line-height:1}
.cert .t2{font-family:'Amiri',serif;font-size:21pt;margin-top:1mm;color:#1d5fae}
.cert .mid{font-size:9.5pt;color:#4a5d80;margin-top:11mm}.cert .mid span,.cert .done span{font-family:'Amiri',serif;font-size:11pt;margin-inline-start:2mm}
.cert .name{font-family:'Cormorant Garamond','Amiri',serif;font-weight:600;font-size:38pt;margin-top:5mm;line-height:1.1}
.cert .nameline{width:120mm;border-top:.25mm solid #2d9cdb;margin:2mm auto 0}
.cert .done{margin-top:11mm;font-size:9.5pt;color:#4a5d80}
.cert .course{font-family:'Cormorant Garamond',serif;font-weight:600;font-size:23pt;margin-top:3mm;line-height:1.1}
.cert .coursear{font-family:'Amiri',serif;font-size:15pt;margin-top:1mm;color:#1d5fae}
.cert .facts{margin-top:7mm;font-size:9.5pt;color:#33466b}.cert .facts b{font-weight:500;color:#10264d}
.cert .sign{position:absolute;left:14mm;right:14mm;bottom:15mm;display:flex;justify-content:space-between;align-items:flex-end}
.cert .s{width:68mm;text-align:center}.cert .s .ln{border-top:.25mm solid #10264d;padding-top:1.5mm}
.cert .s b{display:block;font-family:'Cormorant Garamond',serif;font-weight:600;font-size:13pt}
.cert .s i{display:block;font-size:8pt;color:#4a5d80;font-style:normal;margin-top:.5mm}.cert .s i span{font-family:'Amiri',serif;font-size:9.5pt}
.cert .seal{width:26mm;height:26mm;border-radius:50%;border:.35mm solid #2d9cdb;display:flex;align-items:center;justify-content:center;position:relative}
.cert .seal:before{content:"";position:absolute;inset:1.4mm;border-radius:50%;border:.15mm dashed #2d9cdb}
.cert .seal div{font-family:'Cormorant Garamond',serif;font-weight:600;font-size:21pt;color:#1d5fae;letter-spacing:-.02em}
.cert .foot{position:absolute;left:0;right:0;bottom:6mm;font-size:7.5pt;color:#6b7c9c}
.certwrap{overflow:auto;padding:8px 0}
@media screen{.certzoom{zoom:.5}}
@media print{
  @page{size:297mm 210mm;margin:0}
  html,body{background:#fff!important}
  .side,.pagehead,.noprint{display:none!important}
  .layout{display:block!important}.main{padding:0!important;margin:0!important;max-width:none!important}
  .certwrap{padding:0;overflow:visible}.cert{box-shadow:none}
}`;

function Inner() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);
  const [qr, setQr] = useState('');

  useEffect(() => {
    const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cormorant+Garamond:wght@500;600&family=IBM+Plex+Sans:wght@400;500&display=swap';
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
        <div className="band">
          <img className="lg" src={`${BASE}/logo.png`} alt="" />
          <div className="qrbox" dangerouslySetInnerHTML={{ __html: qr }} />
          <div className="scan">Scan to verify<br />امسح للتحقق من الشهادة</div>
          <div className="refv">Certificate reference / رقم الشهادة<b>{ce.certificate_no}</b>Verification code / رمز التحقق<b style={{ fontSize: '11pt' }}>{ce.verify_code}</b></div>
        </div>
        <div className="frame" />
        <div className="in">
          <div className="t1">Certificate of Completion</div>
          <div className="t2" dir="rtl">شهادة إتمام دورة</div>
          <div className="mid">This is to certify that<span>تشهد جسر المهارة الدولية بأن</span></div>
          <div className="name" dir="auto">{student.name}</div>
          <div className="nameline" />
          <div className="done">has successfully completed the course<span>قد أتمّ بنجاح دورة</span></div>
          <div className="course">{course.name}{course.level ? ` · ${course.level}` : ''}</div>
          {course.title_ar && <div className="coursear" dir="rtl">{course.title_ar}</div>}
          <div className="facts"><b>{course.total_sessions} sessions · {hours} hours</b> &nbsp;·&nbsp; Issued on <b>{date}</b></div>
          <div className="sign">
            <div className="s"><div className="ln"><b>{teacher.name}</b><i>Course teacher <span>· معلم الدورة</span></i></div></div>
            <div className="seal"><div>SB</div></div>
            <div className="s"><div className="ln"><b>{FOUNDER.en}</b><i>{FOUNDER.role_en} <span>· {FOUNDER.role_ar}</span></i></div></div>
          </div>
          <div className="foot">SkillBridge International · Verify at www.skillbridge-int.com/verify.html · Ref. {ce.certificate_no}</div>
        </div>
      </div></div></div>
    </>
  );
}

export default function Certificate() {
  return <Shell title="Certificate" subtitle="Print preview" roles={ROLES}><Inner /></Shell>;
}
