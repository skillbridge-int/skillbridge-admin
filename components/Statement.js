// Participation document for conversation courses: the approved Statement of Attendance design.
// It confirms attendance only: no language level, no reference number, no signatures.
const NAVY = '#0f2447', GREY = '#41526b';
const day = (d, lang, year = true) => new Date(d + 'T00:00:00').toLocaleDateString(lang === 'ar' ? 'ar-LY-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', ...(year ? { year: 'numeric' } : {}) });
const row = { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' };
const col = { flex: '1 1 0', margin: 0 };

// marks: one entry per class held, in date order: { date, present }
export default function Statement({ student, course, issuedOn, marks, base }) {
  const attended = marks.filter((m) => m.present).length;
  const first = marks[0].date, last = marks[marks.length - 1].date;
  const t0 = new Date(first + 'T00:00:00');
  const weeks = [];
  marks.forEach((m) => { const w = Math.floor(Math.round((new Date(m.date + 'T00:00:00') - t0) / 864e5) / 7); (weeks[w] = weeks[w] || []).push(m); });
  const groups = Array.from(weeks, (g) => g || []);
  const slot = 650 / groups.length;
  const step = Math.min(21, (slot - 12) / Math.max(...groups.map((g) => g.length)));
  const bar = Math.max(3, Math.min(10, step - 4));
  const name = course.name.split(' · ')[0];
  const adults = course.name.includes('Adults'), group = course.name.includes('Group');
  const nameAr = (course.title_ar || course.name).replace(/\s*\(.*\)\s*$/, '');
  const sameYear = first.slice(0, 4) === last.slice(0, 4);
  return (
    <div style={{ position: 'relative', boxSizing: 'border-box', width: 794, height: 1123, padding: '56px 72px', background: '#fff', color: '#1c2b44', fontFamily: "'IBM Plex Sans Arabic',system-ui,sans-serif", fontSize: 16, lineHeight: 1.65, display: 'flex', flexDirection: 'column' }}>
      <div style={{ ...row, alignItems: 'flex-start' }}>
        <img src={`${base}/logo-report.png`} alt="SkillBridge International" style={{ width: 131, height: 'auto' }} />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', fontSize: 15 }}><span>Issued on {day(issuedOn, 'en')}</span><span dir="rtl">صدرت في {day(issuedOn, 'ar')}</span></div>
      </div>
      <div style={{ ...row, marginTop: 36, color: NAVY }}>
        <h1 style={{ margin: 0, fontSize: 34, lineHeight: 1.3, fontWeight: 700 }}>Statement of Attendance</h1>
        <h1 dir="rtl" style={{ margin: 0, fontSize: 36, lineHeight: 1.3, fontWeight: 700 }}>إفادة حضور</h1>
      </div>
      <div style={{ marginTop: 10, height: 2, background: NAVY, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }} />
      <div dir="auto" style={{ marginTop: 34, fontSize: 26, fontWeight: 600, color: NAVY, textAlign: 'center' }}>{student.name}</div>
      <div style={{ display: 'flex', gap: 44, marginTop: 18 }}>
        <p style={col}>SkillBridge International states that the student named above attended the <strong>{name}</strong> course{adults ? ' for adults' : ''}, from {day(first, 'en', !sameYear)} to {day(last, 'en')}. It was a live online {group ? 'group' : 'one-to-one'} course.</p>
        <p dir="rtl" style={{ ...col, lineHeight: 1.8 }}>تفيد <bdi>SkillBridge International</bdi> بأن الطالب/ة المذكور/ة أعلاه حضر/ت دورة <strong>{nameAr}</strong>، من {day(first, 'ar', !sameYear)} إلى {day(last, 'ar')}. وهي دورة {group ? 'جماعية' : 'فردية'} مباشرة عبر الإنترنت.</p>
      </div>
      <div style={{ marginTop: 34 }}>
        <div style={{ ...row, fontSize: 19, fontWeight: 600, color: NAVY }}><span>Attended {attended} of {marks.length} classes</span><span dir="rtl">الحضور: {attended} حصة من {marks.length}</span></div>
        <svg role="img" aria-label={`${attended} of ${marks.length} classes attended`} width="650" height="98" viewBox="0 0 650 98" style={{ display: 'block', marginTop: 14 }}>
          {groups.map((g, w) => g.map((m, i) => m.present
            ? <rect key={w + '-' + i} x={w * slot + i * step} y="0" width={bar} height="68" fill={NAVY} />
            : <rect key={w + '-' + i} x={w * slot + i * step + 1} y="1" width={bar - 2} height="66" fill="#fff" stroke="#6f88a8" strokeWidth="1.5" />))}
          {groups.map((g, w) => <text key={w} x={w * slot + ((g.length - 1) * step + bar) / 2} y="92" fontSize="14" textAnchor="middle" fill={GREY}>{w + 1}</text>)}
        </svg>
        <div style={{ ...row, fontSize: 13.5, color: GREY }}><span>Classes by week; an empty bar is an absence</span><span dir="rtl">الحصص حسب الأسبوع، والعمود الفارغ غياب</span></div>
      </div>
      <div style={{ display: 'flex', gap: 44, marginTop: 28, paddingTop: 14, borderTop: '1px solid #a9b8cc', fontWeight: 600, color: NAVY }}>
        <p style={col}>This statement confirms attendance only. It does not certify a language level.</p>
        <p dir="rtl" style={col}>تثبت هذه الإفادة الحضور فقط، ولا تُعدّ شهادة بمستوى لغوي.</p>
      </div>
      <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 40, fontSize: 14, color: GREY }}>
        <div>
          <div style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
            <img src={`${base}/stamp-ar.png`} alt="ختم شركة جسر المهارة للتدريب والاستشارات" style={{ width: 132, height: 132, objectFit: 'contain' }} />
            <img src={`${base}/stamp-en.png`} alt="Stamp of SkillBridge International Center" style={{ width: 132, height: 132, objectFit: 'contain' }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, marginTop: 10 }}><span>Issued by the administration</span><span dir="rtl">صدرت من الإدارة</span></div>
        </div>
        <div style={{ textAlign: 'right', lineHeight: 1.7 }}><div>To confirm this statement</div><div dir="rtl">للتأكد من هذه الإفادة</div><div><bdi>+218 92 660 1818</bdi></div><div>www.skillbridge-int.com</div></div>
      </div>
    </div>
  );
}
