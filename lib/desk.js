import { supabase } from './supabase';

export const KINDS = { plan: 'Lesson plan', report: 'Report', invoice: 'Invoice or receipt', document: 'Document', other: 'Other' };
export const DESK_STATUS = {
  new: ['Sent', 'active'],
  received: ['Received', 'completed'],
  revision: ['Needs changes', 'unpaid'],
  approved: ['Approved', 'completed'],
  archived: ['Archived', ''],
};

export async function uploadDeskFile(teacherId, file) {
  if (file.size > 10 * 1024 * 1024) throw new Error('The file is larger than 10 MB. Send a link instead.');
  const safe = file.name.replace(/[^A-Za-z0-9._-]+/g, '_');
  const path = `${teacherId}/${crypto.randomUUID()}-${safe}`;
  const { error } = await supabase.storage.from('desk-files').upload(path, file);
  if (error) throw new Error(error.message);
  return { file_path: path, file_name: file.name };
}
export async function openDeskFile(path) {
  const { data, error } = await supabase.storage.from('desk-files').createSignedUrl(path, 3600);
  if (error) return alert('Could not open the file: ' + error.message);
  window.open(data.signedUrl, '_blank', 'noopener');
}
