'use client';
import { supabase } from './supabase';

// Phones (iPhone Safari especially) block a new tab that is opened after waiting for the server,
// so the button seems to do nothing. Downloads therefore stay in the same tab, and views open
// the tab first and fill it in afterwards.
export async function downloadFile(bucket, path, name) {
  const fileName = (name || path.split('/').pop()).replace(/[&#?%]+/g, '_');
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 3600, { download: fileName });
  if (error) return alert('Could not download the file: ' + error.message);
  const a = document.createElement('a');
  a.href = data.signedUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function viewFile(bucket, path) {
  const tab = window.open('', '_blank');
  if (tab) tab.opener = null;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 3600);
  if (error) { if (tab) tab.close(); return alert('Could not open the file: ' + error.message); }
  if (tab) tab.location.replace(data.signedUrl); else window.location.assign(data.signedUrl);
}
