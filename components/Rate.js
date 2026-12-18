'use client';
import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { TEACHER_Q, COURSE_Q, CENTER_Q, SCALE, REC, qText } from '../lib/evalq';

const T = {
  en: {
    title: 'Rate your course', teacherLine: 'Teacher', returned: 'The center asked you to correct something in your review:', resend: 'Send the corrected review', intro: 'Your answers help us improve. The teacher will never see your name, and the center reads every comment first.',
    teacher: 'About the teacher', course: 'About the course', center: 'About the center (only the center sees this)',
    rec: 'Would you recommend this teacher to others?', liked: 'What did you like most? (optional)', improve: 'What would you suggest we improve? (optional)',
    only: 'Anything you would like to tell the center only? (optional)', send: 'Send my review', sending: 'Sending…',
    need: 'Please answer every rating question and the recommendation question.', thanks: 'Thank you. Your review was sent to the center.',
  },
  ar: {
    title: 'قيّم دورتك', teacherLine: 'المعلم', returned: 'طلبت منك الإدارة تعديل شيء في تقييمك:', resend: 'إرسال التقييم بعد التعديل', intro: 'إجاباتك تساعدنا على التحسن. لن يرى المعلم اسمك أبدًا، وتقرأ الإدارة كل تعليق قبل أي شيء.',
    teacher: 'عن المعلم', course: 'عن الدورة', center: 'عن المركز (تراه الإدارة فقط)',
    rec: 'هل توصي بهذا المعلم لغيرك؟', liked: 'ما الذي أعجبك أكثر؟ (اختياري)', improve: 'ما الذي تقترح تحسينه؟ (اختياري)',
    only: 'هل تريد إضافة شيء للإدارة فقط؟ (اختياري)', send: 'إرسال التقييم', sending: 'جارٍ الإرسال…',
    need: 'من فضلك أجب عن كل أسئلة التقييم وعن سؤال التوصية.', thanks: 'شكرًا لك. وصل تقييمك إلى الإدارة.',
  },
};

function Scale({ q, lang, value, onChange }) {
  return (
    <div style={{ margin: '12px 0' }}>
      <div style={{ fontWeight: 600, marginBottom: 6 }}>{qText(q, lang)}</div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} onClick={() => onChange(n)} title={SCALE[lang][n - 1]}
            className={value === n ? '' : 'ghost'} style={{ minWidth: 44 }}>{n}</button>
        ))}
      </div>
      <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>{value ? SCALE[lang][value - 1] : `1 = ${SCALE[lang][0]} · 5 = ${SCALE[lang][4]}`}</div>
    </div>
  );
}

export default function Rate({ cls, existing, onDone }) {
  const [lang, setLang] = useState(existing?.lang || 'en');
  const [a, setA] = useState(existing?.ratings || {});
  const [rec, setRec] = useState(existing?.recommend || '');
  const [liked, setLiked] = useState(existing?.liked || '');
  const [improve, setImprove] = useState(existing?.improve || '');
  const [only, setOnly] = useState(existing?.center_only || '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const t = T[lang];
  const required = [...TEACHER_Q, ...COURSE_Q, ...CENTER_Q].map((q) => q[0]);

  const send = async (e) => {
    e.preventDefault(); setErr('');
    if (!rec || required.some((k) => !a[k])) return setErr(t.need);
    setBusy(true);
    const body = { lang, ratings: a, recommend: rec, liked: liked.trim() || null, improve: improve.trim() || null, center_only: only.trim() || null };
    const { error } = existing
      ? await supabase.from('evaluations').update({ ...body, status: 'pending' }).eq('id', existing.id)
      : await supabase.from('evaluations').insert({ class_id: cls.class_id, student_id: cls.student_id, ...body });
    setBusy(false);
    if (error) return setErr(error.message);
    onDone();
  };
  const group = (title, list) => (<><h4 style={{ margin: '18px 0 0' }}>{title}</h4>{list.map((q) => <Scale key={q[0]} q={q} lang={lang} value={a[q[0]]} onChange={(n) => setA({ ...a, [q[0]]: n })} />)}</>);

  return (
    <form className="card" onSubmit={send} dir={lang === 'ar' ? 'rtl' : 'ltr'} style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0 }}>{t.title}: {cls.label}</h3>
        <span style={{ display: 'flex', gap: 6 }}>
          <button type="button" className={lang === 'en' ? 'small' : 'small ghost'} onClick={() => setLang('en')}>English</button>
          <button type="button" className={lang === 'ar' ? 'small' : 'small ghost'} onClick={() => setLang('ar')}>العربية</button>
        </span>
      </div>
      {cls.teacher && <p style={{ margin: '8px 0 0' }}>{t.teacherLine}: <b>{cls.teacher}</b></p>}
      {existing?.return_note && <div className="card" style={{ background: '#fff7e6', margin: '10px 0' }}><b>{t.returned}</b><p style={{ whiteSpace: 'pre-wrap', margin: '6px 0 0' }} dir="auto">{existing.return_note}</p></div>}
      <p className="muted">{t.intro}</p>
      {group(t.teacher, TEACHER_Q)}
      <div style={{ margin: '12px 0' }}>
        <div style={{ fontWeight: 600, marginBottom: 6 }}>{t.rec}</div>
        <div style={{ display: 'flex', gap: 6 }}>
          {Object.keys(REC).map((k) => <button type="button" key={k} className={rec === k ? '' : 'ghost'} onClick={() => setRec(k)}>{REC[k][lang === 'ar' ? 1 : 0]}</button>)}
        </div>
      </div>
      {group(t.course, COURSE_Q)}
      {group(t.center, CENTER_Q)}
      <label style={{ display: 'block', marginTop: 14 }}>{t.liked}<textarea rows={3} value={liked} onChange={(e) => setLiked(e.target.value)} /></label>
      <label style={{ display: 'block', marginTop: 10 }}>{t.improve}<textarea rows={3} value={improve} onChange={(e) => setImprove(e.target.value)} /></label>
      <label style={{ display: 'block', marginTop: 10 }}>{t.only}<textarea rows={2} value={only} onChange={(e) => setOnly(e.target.value)} /></label>
      {err && <p style={{ color: 'var(--red, #c0392b)' }}>{err}</p>}
      <p><button disabled={busy}>{busy ? t.sending : existing ? t.resend : t.send}</button></p>
    </form>
  );
}
