import { Router } from 'express';
import crypto from 'node:crypto';
import rateLimit from 'express-rate-limit';
import { requireAdmin } from '../middleware/admin.middleware.js';
import { audit } from '../utils/audit.js';
import { deleteStorageObject, uploadImage, uploadDocument, createDatedUploadFolder } from '../utils/storage.js';
const router=Router();const MAX_BYTES=5*1024*1024;const MAX_DOCUMENT_BYTES=10*1024*1024;
const ALLOWED={jpeg:{mime:'image/jpeg',ext:'jpg'},png:{mime:'image/png',ext:'png'},webp:{mime:'image/webp',ext:'webp'},gif:{mime:'image/gif',ext:'gif'}};
function detectImage(b){if(b.length>=8&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return ALLOWED.png;if(b.length>=3&&b.subarray(0,3).equals(Buffer.from([255,216,255])))return ALLOWED.jpeg;if(b.length>=6&&['GIF87a','GIF89a'].includes(b.subarray(0,6).toString('ascii')))return ALLOWED.gif;if(b.length>=12&&b.subarray(0,4).toString('ascii')==='RIFF'&&b.subarray(8,12).toString('ascii')==='WEBP')return ALLOWED.webp;return null;}
function parseMultipart(req,expectedField='image',maxBytes=MAX_BYTES){return new Promise((resolve,reject)=>{const ct=req.headers['content-type']||'';const match=ct.match(/boundary=(?:"([^"]+)"|([^;]+))/i);if(!match)return reject(Object.assign(new Error('Invalid multipart request'),{status:400}));const boundary=Buffer.from(`--${match[1]||match[2]}`);const chunks=[];let total=0;req.on('data',chunk=>{total+=chunk.length;if(total>maxBytes+1024*1024){req.destroy();return reject(Object.assign(new Error('File is too large'),{status:413}));}chunks.push(chunk);});req.on('error',reject);req.on('end',()=>{try{const body=Buffer.concat(chunks),headerEnd=body.indexOf(Buffer.from('\r\n\r\n')),first=body.indexOf(boundary);if(headerEnd<0||first<0||first>headerEnd)throw Object.assign(new Error('Invalid multipart upload'),{status:400});const headers=body.subarray(first+boundary.length+2,headerEnd).toString('utf8'),fm=headers.match(/filename="([^"]*)"/i),field=headers.match(/name="([^"]+)"/i);if(field?.[1]!==expectedField)throw Object.assign(new Error(`Expected upload field: ${expectedField}`),{status:400});if(!fm?.[1])throw Object.assign(new Error('No file supplied'),{status:400});const dataStart=headerEnd+4,next=body.indexOf(boundary,dataStart);if(next<0)throw Object.assign(new Error('Invalid multipart file data'),{status:400});resolve({originalName:fm[1],buffer:body.subarray(dataStart,next-2)});}catch(e){reject(e);}});});}
const uploadLimiter=rateLimit({windowMs:15*60*1000,limit:20,standardHeaders:'draft-7',legacyHeaders:false,message:{error:'Too many uploads. Please try again later.'}});
router.post('/image',uploadLimiter,requireAdmin,async(req,res,next)=>{try{if(!String(req.headers['content-type']||'').toLowerCase().startsWith('multipart/form-data'))return res.status(415).json({error:'Use multipart/form-data for image uploads'});const{originalName,buffer}=await parseMultipart(req,'image',MAX_BYTES);if(!buffer.length||buffer.length>MAX_BYTES)return res.status(413).json({error:'Image must be between 1 byte and 5 MB'});const detected=detectImage(buffer);if(!detected)return res.status(415).json({error:'Only JPEG, PNG, WebP and GIF images are allowed'});const folder=createDatedUploadFolder(req.query.scope||'portfolio');const uploaded=await uploadImage(buffer,detected.mime,folder.path);await audit(req,'UPLOAD','media','Image uploaded to Supabase Storage',uploaded.path,{mimeType:detected.mime,size:buffer.length,originalName,folder:folder.name,scope:req.query.scope||'portfolio'});res.status(201).json({url:uploaded.url,filename:uploaded.filename,path:uploaded.path,folder:folder.name,folderPath:folder.path,mimeType:detected.mime,size:buffer.length,originalName});}catch(e){next(e);}});
router.delete('/image',requireAdmin,async(req,res,next)=>{try{const url=typeof req.body?.url==='string'?req.body.url.trim():'';if(!url)return res.status(400).json({error:'Image URL is required'});await deleteStorageObject(url);await audit(req,'DELETE','media','Image removed from Supabase Storage',undefined,{url});res.status(204).end();}catch(e){next(e);}});

router.post('/file',uploadLimiter,requireAdmin,async(req,res,next)=>{
  try{
    if(!String(req.headers['content-type']||'').toLowerCase().startsWith('multipart/form-data'))return res.status(415).json({error:'Use multipart/form-data for file uploads'});
    const{originalName,buffer}=await parseMultipart(req,'file',MAX_DOCUMENT_BYTES);
    if(!buffer.length||buffer.length>MAX_DOCUMENT_BYTES)return res.status(413).json({error:'Document must be between 1 byte and 10 MB'});
    const isPdf=buffer.subarray(0,5).toString('ascii')==='%PDF-';
    const isDocx=originalName.toLowerCase().endsWith('.docx')&&buffer.length>=4&&buffer[0]===0x50&&buffer[1]===0x4b&&buffer[2]===0x03&&buffer[3]===0x04;
    const mimeType=isPdf?'application/pdf':isDocx?'application/vnd.openxmlformats-officedocument.wordprocessingml.document':'';
    if(!mimeType)return res.status(415).json({error:'Only valid PDF and DOCX CV documents are supported'});
    const uploaded=await uploadDocument(buffer,mimeType,'documents');
    await audit(req,'UPLOAD','cvs','CV document uploaded to Supabase Storage',uploaded.path,{mimeType,size:buffer.length,originalName});
    res.status(201).json({url:uploaded.url,filename:uploaded.filename,path:uploaded.path,mimeType,size:buffer.length,originalName});
  }catch(e){next(e);}
});
router.delete('/file',requireAdmin,async(req,res,next)=>{
  try{
    const url=typeof req.body?.url==='string'?req.body.url.trim():'';
    if(!url)return res.status(400).json({error:'File URL is required'});
    await deleteStorageObject(url);
    await audit(req,'DELETE','cvs','Document removed from Supabase Storage',undefined,{url});
    res.status(204).end();
  }catch(e){next(e);}
});

export default router;
