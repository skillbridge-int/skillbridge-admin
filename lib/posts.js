'use client';
import { supabase } from './supabase';
import { downloadFile, viewFile } from './files';

export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
export const fmtTime = (d) => (d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
export const isOverdue = (due) => due && String(due) < new Date().toISOString().slice(0, 10);

export const openFile = (path, name) => downloadFile('task-files', path, name);

export async function uploadTaskFile(classId, file) {
  if (file.size > 10 * 1024 * 1024) throw new Error('The file is larger than 10 MB. Share a link instead.');
  const safe = file.name.replace(/[^A-Za-z0-9._-]+/g, '_');
  const path = `${classId}/${crypto.randomUUID()}-${safe}`;
  const { error } = await supabase.storage.from('task-files').upload(path, file);
  if (error) throw new Error(error.message);
  return { file_path: path, file_name: file.name };
}

export const SUB_STATUS = {
  submitted: { label: 'Waiting for correction', cls: 'active' },
  reviewed: { label: 'Corrected', cls: 'paid' },
  revise: { label: 'Please revise and send again', cls: 'unpaid' },
};

export const openSubmissionFile = (path) => viewFile('task-submissions', path);

export async function uploadSubmissionFile(classId, studentId, file) {
  if (file.size > 10 * 1024 * 1024) throw new Error('The file is larger than 10 MB. Send a smaller file or a link in the text box.');
  const safe = file.name.replace(/[^A-Za-z0-9._-]+/g, '_');
  const path = `${classId}/${studentId}/${crypto.randomUUID()}-${safe}`;
  const { error } = await supabase.storage.from('task-submissions').upload(path, file);
  if (error) throw new Error(error.message);
  return { file_path: path, file_name: file.name };
}
