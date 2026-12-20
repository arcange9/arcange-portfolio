import crypto from 'node:crypto';
import { env } from '../config/environment.js';

const IMAGE_EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif'
};

function requireStorageConfig() {
  if (!env.supabaseUrl || !env.supabaseSecretKey || !env.supabaseBucket) {
    throw Object.assign(new Error('Supabase Storage is not configured'), { status: 503 });
  }
}

function encodeStoragePath(value) {
  return String(value).split('/').map(encodeURIComponent).join('/');
}

function objectUrl(pathname) {
  return `${env.supabaseUrl.replace(/\/$/, '')}/storage/v1/object/public/${encodeURIComponent(env.supabaseBucket)}/${encodeStoragePath(pathname)}`;
}

export function isManagedStorageUrl(value) {
  if (!value || !env.supabaseUrl || !env.supabaseBucket) return false;
  try {
    const url = new URL(value);
    return url.origin === new URL(env.supabaseUrl).origin &&
      url.pathname.startsWith(`/storage/v1/object/public/${env.supabaseBucket}/`);
  } catch {
    return false;
  }
}

export function getManagedStoragePath(value) {
  if (!isManagedStorageUrl(value)) return null;
  try {
    const url = new URL(value);
    const prefix = `/storage/v1/object/public/${env.supabaseBucket}/`;
    if (!url.pathname.startsWith(prefix)) return null;
    const pathname = decodeURIComponent(url.pathname.slice(prefix.length));
    if (!pathname || pathname.includes('..') || pathname.startsWith('/')) return null;
    return pathname;
  } catch {
    return null;
  }
}

export async function listStoredDocuments(prefix='documents', limit=100) {
  requireStorageConfig();
  const safePrefix=String(prefix||'documents').split('/').filter(Boolean).join('/');
  if(!safePrefix||safePrefix.split('/').some(part=>part==='.'||part==='..')) {
    throw Object.assign(new Error('Invalid document folder'),{status:400});
  }
  const baseUrl=env.supabaseUrl.endsWith('/')?env.supabaseUrl.slice(0,-1):env.supabaseUrl;
  const endpoint=baseUrl+'/storage/v1/object/list/'+encodeURIComponent(env.supabaseBucket);
  const response=await fetch(endpoint,{
    method:'POST',
    headers:{
      Authorization:'Bearer '+env.supabaseSecretKey,
      apikey:env.supabaseSecretKey,
      'Content-Type':'application/json'
    },
    body:JSON.stringify({
      prefix:safePrefix,
      limit:Math.min(Math.max(Number(limit)||100,1),1000),
      offset:0,
      sortBy:{column:'created_at',order:'desc'}
    })
  });
  if(!response.ok){
    const detail=await response.text().catch(()=>'');
    throw Object.assign(new Error('Unable to list uploaded CV files'+(detail?': '+detail.slice(0,200):'')),{status:response.status>=400&&response.status<500?response.status:502});
  }
  const rows=await response.json();
  if(!Array.isArray(rows))throw Object.assign(new Error('Unexpected Supabase Storage response'),{status:502});
  return rows.filter(item=>item&&typeof item.name==='string'&&item.name&&!item.name.includes('/'))
    .map(item=>{
      const pathname=safePrefix+'/'+item.name;
      const lowerName=item.name.toLowerCase();
      const extensionMime=lowerName.endsWith('.pdf')?'application/pdf':lowerName.endsWith('.docx')?'application/vnd.openxmlformats-officedocument.wordprocessingml.document':'';
      return {
        filename:item.name,
        path:pathname,
        url:objectUrl(pathname),
        mimeType:extensionMime||item.metadata?.mimetype||item.metadata?.contentType||'',
        size:Number(item.metadata?.size)||0,
        createdAt:item.created_at||item.updated_at||null
      };
    })
    .filter(item=>item.mimeType==='application/pdf'||item.mimeType==='application/vnd.openxmlformats-officedocument.wordprocessingml.document');
}

export async function uploadDocument(buffer, mimeType, folder = 'documents') {
  requireStorageConfig();
  const documentExtensions = { 'application/pdf': 'pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx' };
  const extension = documentExtensions[mimeType];
  if (!extension) throw Object.assign(new Error('Unsupported document MIME type'), { status: 415 });
  const filename = crypto.randomBytes(18).toString('hex') + '.' + extension;
  const storagePath = folder + '/' + filename;
  const endpoint = (env.supabaseUrl.endsWith('/') ? env.supabaseUrl.slice(0, -1) : env.supabaseUrl) + '/storage/v1/object/' + encodeURIComponent(env.supabaseBucket) + '/' + encodeStoragePath(storagePath);
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.supabaseSecretKey, apikey: env.supabaseSecretKey, 'Content-Type': mimeType, 'Cache-Control': '31536000', 'x-upsert': 'false' },
    body: buffer
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw Object.assign(new Error('Supabase document upload failed' + (detail ? ': ' + detail.slice(0, 240) : '')), { status: response.status >= 400 && response.status < 500 ? response.status : 502 });
  }
  return { filename, path: storagePath, url: objectUrl(storagePath) };
}
const UPLOAD_SCOPES = new Set(['gallery','projects','profiles','achievements','certificates','portfolio']);

export function createDatedUploadFolder(scope='portfolio', date=new Date()) {
  const safeScope=String(scope||'portfolio').toLowerCase();
  if(!UPLOAD_SCOPES.has(safeScope))throw Object.assign(new Error('Invalid upload folder'),{status:400});
  const year=String(date.getUTCFullYear());
  const month=String(date.getUTCMonth()+1).padStart(2,'0');
  const day=String(date.getUTCDate()).padStart(2,'0');
  return {name:`${year}-${month}-${day}`,path:`${safeScope}/${year}/${month}/${day}`};
}

export async function uploadImage(buffer, mimeType, folder = 'images') {
  requireStorageConfig();
  const extension = IMAGE_EXTENSIONS[mimeType];
  if (!extension) throw Object.assign(new Error('Unsupported image MIME type'), { status: 415 });

  const filename = `${crypto.randomBytes(18).toString('hex')}.${extension}`;
  const storagePath = `${folder}/${filename}`;
  const endpoint = `${env.supabaseUrl.replace(/\/$/, '')}/storage/v1/object/${encodeURIComponent(env.supabaseBucket)}/${encodeStoragePath(storagePath)}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.supabaseSecretKey}`,
      apikey: env.supabaseSecretKey,
      'Content-Type': mimeType,
      'Cache-Control': '31536000',
      'x-upsert': 'false'
    },
    body: buffer
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw Object.assign(new Error(`Supabase upload failed${detail ? `: ${detail.slice(0, 240)}` : ''}`), { status: response.status >= 400 && response.status < 500 ? response.status : 502 });
  }

  return { filename, path: storagePath, url: objectUrl(storagePath) };
}

export async function deleteStorageObject(value) {
  requireStorageConfig();
  const storagePath = getManagedStoragePath(value);
  if (!storagePath) return false;

  const endpoint = `${env.supabaseUrl.replace(/\/$/, '')}/storage/v1/object/${encodeURIComponent(env.supabaseBucket)}/${encodeStoragePath(storagePath)}`;
  const response = await fetch(endpoint, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${env.supabaseSecretKey}`,
      apikey: env.supabaseSecretKey
    }
  });

  if (response.ok || response.status === 404) return true;
  const detail = await response.text().catch(() => '');
  throw Object.assign(new Error(`Supabase delete failed${detail ? `: ${detail.slice(0, 240)}` : ''}`), { status: response.status >= 400 && response.status < 500 ? response.status : 502 });
}
