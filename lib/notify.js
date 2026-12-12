import { supabase } from './supabase';

// Items created before this moment never show a red badge, so nobody gets a flood of old news.
export const CUTOVER = '2026-12-12T21:00:00+02:00';

const none = { taskIds: [], noteIds: [], commentIds: [], feedbackKeys: [], waiting: 0, reviews: 0, parentTotal: 0, teacherTotal: 0 };

export async function loadCounts(me) {
  if (!me) return none;
  const role = me.role;
  const seenQ = supabase.from('seen_items').select('kind,item_id,seen_at');
  const out = { ...none };
  const sr = await seenQ;
  const seen = new Map((sr.data || []).map((x) => [x.kind + ':' + x.item_id, x.seen_at]));
  const isNew = (kind, id) => !seen.has(kind + ':' + id);

  if (role === 'parent') {
    const [t, n, c, s] = await Promise.all([
      supabase.from('tasks').select('id,author_id').gt('created_at', CUTOVER),
      supabase.from('class_notes').select('id,author_id').gt('created_at', CUTOVER),
      supabase.from('task_comments').select('id,author_id').gt('created_at', CUTOVER),
      supabase.from('task_submissions').select('task_id,student_id,reviewed_at').not('reviewed_at', 'is', null).gt('reviewed_at', CUTOVER),
    ]);
    out.taskIds = (t.data || []).filter((x) => x.author_id !== me.id && isNew('task', x.id)).map((x) => String(x.id));
    out.noteIds = (n.data || []).filter((x) => x.author_id !== me.id && isNew('note', x.id)).map((x) => String(x.id));
    out.commentIds = (c.data || []).filter((x) => x.author_id !== me.id && isNew('comment', x.id)).map((x) => String(x.id));
    out.feedbackKeys = (s.data || []).filter((x) => { const k = 'feedback:' + x.task_id + '|' + x.student_id; return !seen.has(k) || new Date(seen.get(k)) < new Date(x.reviewed_at); }).map((x) => x.task_id + '|' + x.student_id);
    out.parentTotal = out.taskIds.length + out.noteIds.length + out.commentIds.length + out.feedbackKeys.length;
  } else if (role === 'teacher' || role === 'coordinator') {
    const [c, s] = await Promise.all([
      supabase.from('task_comments').select('id,author_id').gt('created_at', CUTOVER),
      role === 'teacher' ? supabase.from('task_submissions').select('task_id,student_id').eq('status', 'submitted') : Promise.resolve({ data: [] }),
    ]);
    out.commentIds = (c.data || []).filter((x) => x.author_id !== me.id && isNew('comment', x.id)).map((x) => String(x.id));
    out.waiting = (s.data || []).length;
    out.teacherTotal = out.commentIds.length + out.waiting;
  } else if (role === 'admin') {
    const r = await supabase.from('evaluations').select('id', { count: 'exact', head: true }).eq('status', 'pending');
    out.reviews = r.count || 0;
  }
  return out;
}

export async function markSeen(me, kind, ids) {
  if (!me || !ids || !ids.length) return;
  const now = new Date().toISOString();
  await supabase.from('seen_items').upsert(ids.map((id) => ({ profile_id: me.id, kind, item_id: String(id), seen_at: now })), { onConflict: 'profile_id,kind,item_id' });
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('sb:refresh'));
}
