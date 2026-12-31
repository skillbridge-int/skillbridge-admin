'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase, BASE, ROLE_LABEL, VERSION } from '../lib/supabase';
import { loadCounts } from '../lib/notify';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

// icon paths (24x24, stroke)
const ICONS = {
  dashboard: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
  students: 'M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0zM4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1',
  classes: 'M4 19V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14M4 19a2 2 0 0 0 2 2h12M8 7h8M8 11h8M8 15h5',
  payments: 'M2 7h20v12H2zM2 11h20M6 15h4',
  teachers: 'M12 3 2 8l10 5 10-5-10-5zM6 10.5V15c0 1.5 3 3 6 3s6-1.5 6-3v-4.5',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  log: 'M12 5v14M5 12h14',
  sessions: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  home: 'M3 11l9-8 9 8M5 10v10h14V10',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  posts: 'M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12',
  family: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM17 12a2.5 2.5 0 1 0 0-5M3 20v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1M17 14a4 4 0 0 1 4 4v2',
};
export const Icon = ({ name, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={ICONS[name] || ICONS.dashboard} />
  </svg>
);


// Announcements that still need the user's "I read and understood".
function AckBanner({ me, onCount }) {
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(null);
  const load = async () => {
    const [a, r] = await Promise.all([
      supabase.from('announcements').select('id,title,body,important,author_id,author_name,created_at').eq('requires_ack', true).order('created_at', { ascending: false }),
      supabase.from('announcement_reads').select('announcement_id'),
    ]);
    const seen = new Set((r.data || []).map((x) => x.announcement_id));
    const open = (a.data || []).filter((x) => !seen.has(x.id) && x.author_id !== me.id);
    open.sort((x, y) => Number(y.important) - Number(x.important));
    setItems(open); onCount(open.length);
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);
  const confirmRead = async (id) => {
    setBusy(id);
    await supabase.from('announcement_reads').insert({ announcement_id: id, profile_id: me.id });
    setBusy(null); load();
  };
  if (!items.length) return null;
  return (
    <div className="ackwrap" role="alert">
      <div className="ackhead"><b>{items.length}</b> announcement{items.length > 1 ? 's' : ''} need{items.length > 1 ? '' : 's'} your confirmation / لديك {items.length} إعلان بانتظار تأكيدك</div>
      {items.map((x) => (
        <div className={`ackitem${x.important ? ' imp' : ''}`} key={x.id}>
          <div className="acktitle">{x.important && <span className="ackflag">Important · مهم</span>}{x.title}</div>
          {x.body && <div className="ackbody" dir="auto">{x.body}</div>}
          <div className="ackfoot"><small>{x.author_name} · {new Date(x.created_at).toLocaleDateString()}</small>
            <button disabled={busy === x.id} onClick={() => confirmRead(x.id)}>{busy === x.id ? '…' : 'I read and understood / قرأت وفهمت'}</button></div>
        </div>
      ))}
    </div>
  );
}

const NAV = {
  admin: [['/', 'Dashboard', 'dashboard'], ['/registrations', 'Registrations', 'students'], ['/level-tests', 'Level tests', 'classes'], ['/students', 'Students', 'students'], ['/classes', 'Classes', 'classes'], ['/sessions', 'Sessions', 'sessions'], ['/log', 'Log a session', 'log'], ['/posts', 'Tasks & news', 'posts'], ['/notes', 'Lecture notes', 'classes'], ['/inbox', 'Teacher inbox', 'posts'], ['/reviews', 'Student reviews', 'posts'], ['/contributions', 'Book contributions', 'posts'], ['/reports', 'Student reports', 'posts'], ['/brief', 'Class brief', 'classes'], ['/families', 'Access', 'family'], ['/payments', 'Payments', 'payments'], ['/receipts', 'Receipts', 'payments'], ['/orders', 'Website orders', 'payments'], ['/catalog', 'Website catalog', 'classes'], ['/teachers', 'Teacher pay', 'teachers'], ['/settings', 'Settings', 'settings']],
  accountant: [['/', 'Dashboard', 'dashboard'], ['/students', 'Students', 'students'], ['/payments', 'Payments', 'payments'], ['/receipts', 'Receipts', 'payments'], ['/orders', 'Website orders', 'payments'], ['/teachers', 'Teacher pay', 'teachers']],
  coordinator: [['/students', 'Students', 'students'], ['/classes', 'Classes', 'classes'], ['/sessions', 'Sessions', 'sessions'], ['/log', 'Log a session', 'log'], ['/posts', 'Tasks & news', 'posts'], ['/notes', 'Lecture notes', 'classes'], ['/families', 'Access', 'family']],
  teacher: [['/teacher', 'My overview', 'home'], ['/log', 'Log a session', 'log'], ['/posts', 'Tasks & news', 'posts'], ['/notes', 'Lecture notes', 'classes'], ['/desk', 'Admin inbox', 'posts'], ['/reports', 'Student reports', 'posts'], ['/brief', 'Class brief', 'classes'], ['/sessions', 'My sessions', 'sessions']],
  parent: [['/parent', 'My learning', 'home']],
};
const HOME = { admin: '/', accountant: '/', coordinator: '/students', teacher: '/teacher', parent: '/parent' };

export default function Shell({ title, subtitle, roles, children }) {
  const router = useRouter();
  const path = usePathname() || '/';
  const [auth, setAuth] = useState(null);       // { role, name, teacherId, email }
  const [state, setState] = useState('checking'); // checking | ok | denied
  const [unread, setUnread] = useState(0);
  const [counts, setCounts] = useState(null);
  useEffect(() => {
    if (!auth) return undefined;
    const run = () => loadCounts(auth).then(setCounts).catch(() => {});
    run();
    window.addEventListener('sb:refresh', run);
    return () => window.removeEventListener('sb:refresh', run);
  }, [auth]);
  const badgeFor = (href) => {
    if (!auth) return 0;
    if (href === '/parent') return unread + (counts ? counts.parentTotal : 0);
    if (href === '/posts') return unread + (counts ? counts.teacherTotal : 0);
    if (href === '/reviews') return counts ? counts.reviews : 0;
    if (href === '/desk') return counts ? counts.deskTeacher : 0;
    if (href === '/reports') return counts ? (auth.role === 'admin' ? counts.reportsPending : counts.reportsReturned) : 0;
    if (href === '/brief') return counts ? counts.briefIds.length : 0;
    if (href === '/inbox') return counts ? counts.deskAdmin : 0;
    if (href === '/registrations') return counts ? counts.registrations : 0;
    if (href === '/level-tests') return counts ? Math.max(0, counts.levelTests) : 0;
    return 0;
  };

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return router.replace('/login/');
      const u = data.session.user;
      const { data: prof } = await supabase.from('profiles').select('role,full_name,teacher_id').eq('id', u.id).maybeSingle();
      if (!prof) return setState('denied');
      const a = { id: u.id, role: prof.role, name: prof.full_name || u.email, teacherId: prof.teacher_id, email: u.email };
      setAuth(a);
      if (roles && !roles.includes(a.role)) return router.replace(HOME[a.role] || '/');
      setState('ok');
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router, (roles || []).join(',')]);

  const out = async () => { await supabase.auth.signOut(); router.replace('/login/'); };

  if (state === 'checking') return <div className="center muted"><div className="spinner" /></div>;
  if (state === 'denied') return <ClaimCode onSignOut={out} />;

  // a teacher sees Level tests only after an admin turns it on for that teacher
  const nav = auth.role === 'teacher' && counts && counts.levelTests >= 0 ? [...NAV.teacher, ['/level-tests', 'Level tests', 'classes']] : NAV[auth.role] || [];
  const isActive = (href) => (href === '/' ? path === '/' : path.startsWith(href));

  return (
    <Ctx.Provider value={{ ...auth, counts, unread }}>
      <div className="layout">
        <aside className="side">
          <div className="brand">
            <img src={`${BASE}/logo-mark.png`} alt="SkillBridge International" className="logo" />
            <div><b>SkillBridge</b><small>International</small></div>
          </div>
          <nav>
            {nav.map(([href, label, icon]) => (
              <Link key={href} href={href} className={isActive(href) ? 'active' : ''}><Icon name={icon} /><span>{label}</span>{badgeFor(href) > 0 && <i className="navbadge">{badgeFor(href)}</i>}</Link>
            ))}
          </nav>
          <div className="who">
            <div className="avatar">{String(auth.name || '?').trim().charAt(0).toUpperCase()}</div>
            <div className="whoText"><b>{auth.name}</b><small>{ROLE_LABEL[auth.role] || auth.role}</small></div>
            <button className="ghost small" onClick={out} title="Sign out">Sign out</button>
          </div>
          <small className="ver">v{VERSION}</small>
        </aside>
        <main className="main">
          <header className="pagehead">
            <h1>{title}</h1>
            {subtitle && <p className="muted">{subtitle}</p>}
          </header>
          {auth.role !== 'admin' && <AckBanner me={auth} onCount={setUnread} />}
          {children}
        </main>
      </div>
    </Ctx.Provider>
  );
}

export function Msg({ msg }) {
  if (!msg) return null;
  return <div className={`msg ${msg.type}`}>{msg.text}</div>;
}

export function Kpi({ label, value, tone = '', icon, hint }) {
  return (
    <div className={`card kpi ${tone}`}>
      {icon && <span className="kicon"><Icon name={icon} size={18} /></span>}
      <small>{label}</small>
      <b>{value}</b>
      {hint && <em>{hint}</em>}
    </div>
  );
}

function ClaimCode({ onSignOut }) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    const { data, error } = await supabase.rpc('claim_invite', { p_code: code, p_name: name });
    setBusy(false);
    if (error) return setMsg({ type: 'err', text: error.message });
    setMsg({ type: 'ok', text: `Linked to ${data}. Opening…` });
    setTimeout(() => { window.location.href = `${BASE}/parent/`; }, 700);
  };
  return (
    <div className="center">
      <form className="card narrow" onSubmit={go}>
        <h2>Welcome</h2>
        <p className="muted">Enter the invite code you received from SkillBridge to see your classes and tasks. Staff: ask the administrator to give you a role.</p>
        <Msg msg={msg} />
        <label>Your name<input value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label style={{ marginTop: 10 }}>Invite code<input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="XXXX-XXXX" /></label>
        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}><button disabled={busy}>Continue</button><button type="button" className="ghost" onClick={onSignOut}>Sign out</button></div>
      </form>
    </div>
  );
}
