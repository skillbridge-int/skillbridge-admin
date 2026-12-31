import { supabase } from './supabase';

// Items created before this moment never show a red badge, so nobody gets a flood of old news.
export const CUTOVER = '2026-12-12T21:00:00+02:00';

const none = { taskIds: [], noteIds: [], commentIds: [], feedbackKeys: [], reportIds: [], briefIds: [], waiting: 0, reviews: 0, parentTotal: 0, teacherTotal: 0, deskTeacher: 0, deskAdmin: 0, reportsPending: 0, reportsReturned: 0, registrations: 0, levelTests: -1 };

export async function loadCounts(me) {
  if (!me) return none;
  const role = me.role;
  const seenQ = supabase.from('seen_items').select('kind,item_id,seen_at');
  const out = { ...none };
  const sr = await seenQ;
  const seen = new Map((sr.data || []).map((x) => [x.kind + ':' + x.item_id, x.seen_at]));
  const isNew = (kind, id) => !seen.has(kind + ':' + id);

  if (role === 'parent') {
    const [t, n, c, s, rp] = await Promise.all([
      supabase.from('tasks').select('id,author_id').gt('created_at', CUTOVER),
      supabase.from('class_notes').select('id,author_id').gt('created_at', CUTOVER),
      supabase.from('task_comments').select('id,author_id').gt('created_at', CUTOVER),
      supabase.from('task_submissions').select('task_id,student_id,reviewed_at').not('reviewed_at', 'is', null).gt('reviewed_at', CUTOVER),
      supabase.from('student_reports').select('id').gt('published_at', CUTOVER),
    ]);
    out.reportIds = (rp.data || []).filter((x) => isNew('report', x.id)).map((x) => String(x.id));
    out.taskIds = (t.data || []).filter((x) => x.author_id !== me.id && isNew('task', x.id)).map((x) => String(x.id));
    out.noteIds = (n.data || []).filter((x) => x.author_id !== me.id && isNew('note', x.id)).map((x) => String(x.id));
    out.commentIds = (c.data || []).filter((x) => x.author_id !== me.id && isNew('comment', x.id)).map((x) => String(x.id));
    out.feedbackKeys = (s.data || []).filter((x) => { const k = 'feedback:' + x.task_id + '|' + x.student_id; return !seen.has(k) || new Date(seen.get(k)) < new Date(x.reviewed_at); }).map((x) => x.task_id + '|' + x.student_id);
    out.parentTotal = out.taskIds.length + out.noteIds.length + out.commentIds.length + out.feedbackKeys.length + out.reportIds.length;
  } else if (role === 'teacher' || role === 'coordinator') {
    const [c, s] = await Promise.all([
      supabase.from('task_comments').select('id,author_id').gt('created_at', CUTOVER),
      role === 'teacher' ? supabase.from('task_submissions').select('task_id,student_id').eq('status', 'submitted') : Promise.resolve({ data: [] }),
    ]);
    out.commentIds = (c.data || []).filter((x) => x.author_id !== me.id && isNew('comment', x.id)).map((x) => String(x.id));
    out.waiting = (s.data || []).length;
    out.teacherTotal = out.commentIds.length + out.waiting;
    if (role === 'teacher') {
      const [rq, it] = await Promise.all([
        supabase.from('desk_requests').select('id').eq('closed', false),
        supabase.from('desk_items').select('id,request_id,status,status_at'),
      ]);
      const sentFor = new Set((it.data || []).filter((x) => x.request_id).map((x) => x.request_id));
      const openReq = (rq.data || []).filter((r) => !sentFor.has(r.id)).length;
      const replies = (it.data || []).filter((x) => { if (x.status === 'new' || !x.status_at || x.status_at < CUTOVER) return false; const k = 'desk_reply:' + x.id; return !seen.has(k) || new Date(seen.get(k)) < new Date(x.status_at); }).length;
      out.deskTeacher = openReq + replies;
      const rr = await supabase.from('student_reports').select('id', { count: 'exact', head: true }).eq('status', 'draft').not('admin_note', 'is', null);
      out.reportsReturned = rr.count || 0;
      const bc = await supabase.rpc('brief_classes');
      out.briefIds = (bc.data || []).filter((id) => isNew('brief', id));
      const lt = await supabase.rpc('lt_waiting');
      out.levelTests = lt.error || typeof lt.data !== 'number' ? -1 : lt.data;
    }
  } else if (role === 'admin') {
    const r = await supabase.from('evaluations').select('id', { count: 'exact', head: true }).eq('status', 'pending');
    out.reviews = r.count || 0;
    const d = await supabase.from('desk_items').select('id', { count: 'exact', head: true }).eq('status', 'new');
    out.deskAdmin = d.count || 0;
    const rs = await supabase.from('student_reports').select('id', { count: 'exact', head: true }).eq('status', 'submitted');
    out.reportsPending = rs.count || 0;
    const rg = await supabase.from('registrations').select('id', { count: 'exact', head: true }).eq('status', 'new');
    out.registrations = rg.count || 0;
    const lt = await supabase.rpc('lt_waiting');
    out.levelTests = lt.error || typeof lt.data !== 'number' ? -1 : lt.data;
  }
  return out;
}

export async function markSeen(me, kind, ids) {
  if (!me || !ids || !ids.length) return;
  const now = new Date().toISOString();
  await supabase.from('seen_items').upsert(ids.map((id) => ({ profile_id: me.id, kind, item_id: String(id), seen_at: now })), { onConflict: 'profile_id,kind,item_id' });
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('sb:refresh'));
}
