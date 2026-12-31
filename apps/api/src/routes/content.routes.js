import { Router } from 'express';
import mongoose from 'mongoose';
import Profile from '../models/Profile.js';
import Project from '../models/Project.js';
import Skill from '../models/Skill.js';
import Education from '../models/Education.js';
import Experience from '../models/Experience.js';
import Achievement from '../models/Achievement.js';
import Certificate from '../models/Certificate.js';
import SocialLink from '../models/SocialLink.js';
import Media from '../models/Media.js';
import CV from '../models/CV.js';
import SiteSettings from '../models/SiteSettings.js';
import ContentRevision from '../models/ContentRevision.js';
import { requireAdmin } from '../middleware/admin.middleware.js';
import { validateContentPayload } from '../utils/validation.js';
import { audit } from '../utils/audit.js';
import { deleteStorageObject, listStoredDocuments } from '../utils/storage.js';

const models={profiles:Profile,projects:Project,skills:Skill,education:Education,experience:Experience,achievements:Achievement,certificates:Certificate,socials:SocialLink,media:Media,cvs:CV,settings:SiteSettings};
const labels={profiles:'Profile',projects:'Project',skills:'Skill',education:'Education',experience:'Experience',achievements:'Achievement',certificates:'Certificate',socials:'Social link',media:'Media',cvs:'CV',settings:'Settings'};
const storageFields={profiles:['photoUrl','resumeUrl'],projects:['imageUrl','galleryImages'],achievements:['imageUrl'],certificates:['imageUrl'],media:['url'],cvs:['url']};
const VERIFIED_EDUCATION = [
  { institution:'Apaper International School', program:'Primary 1–2', level:'Primary Education', startYear:2016, endYear:2017, description:'Primary 1 and Primary 2.', featured:false, published:true },
  { institution:'Indatwa Nursery & Primary', program:'Primary 3–6', level:'Primary Education', startYear:2018, endYear:2022, description:'Completed Primary 3 through Primary 6.', featured:false, published:true },
  { institution:'École Secondaire Kaduha', program:'Secondary 1–3', level:'General Secondary Education', startYear:2022, endYear:2025, description:'Completed Secondary 1 through Secondary 3.', featured:false, published:true },
  { institution:'Karenge Adventist Secondary School', program:'Computer Systems & Architecture — Level 3', level:'Level 3 (L3)', startYear:2025, endYear:2026, description:'Studied Computer Systems & Architecture at Level 3.', featured:true, published:true }
];

async function ensureEducationRecords() {
  for (const item of VERIFIED_EDUCATION) {
    await Education.updateOne(
      { institution:item.institution, program:item.program },
      { $setOnInsert:item },
      { upsert:true }
    );
  }
}

async function ensureCvRecords() {
  const [profile, storedFiles, existing] = await Promise.all([
    Profile.findOne().lean(),
    listStoredDocuments('documents', 200).catch(error => {
      console.warn('CV Storage discovery unavailable:', error.message);
      return [];
    }),
    CV.find().lean()
  ]);
  const candidates = [...storedFiles];
  if (profile?.resumeUrl) {
    candidates.unshift({
      filename:'profile-cv',
      url:profile.resumeUrl,
      path:'',
      mimeType:String(profile.resumeUrl).toLowerCase().split('?')[0].endsWith('.docx')
        ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        : 'application/pdf',
      size:0,
      createdAt:profile.updatedAt || profile.createdAt || new Date().toISOString(),
      profileResume:true
    });
  }
  const existingUrls = new Set(existing.map(item => item.url));
  const activeAlready = existing.some(item => item.active);
  for (const file of candidates) {
    if (!file.url || existingUrls.has(file.url)) continue;
    const date = file.createdAt ? new Date(file.createdAt) : new Date();
    const validDate = Number.isNaN(date.getTime()) ? new Date() : date;
    await CV.updateOne(
      { url:file.url },
      { $setOnInsert:{
        title:file.profileResume ? 'Curriculum Vitae' : 'Uploaded CV · '+validDate.toISOString().slice(0,10),
        url:file.url,
        version:String(existing.length+1)+'.0',
        uploadedAt:validDate,
        originalName:file.filename || '',
        mimeType:file.mimeType || '',
        size:Number(file.size)||0,
        active:!activeAlready && candidates[0]?.url===file.url
      }},
      { upsert:true }
    );
    existingUrls.add(file.url);
  }
  const profileCv = profile?.resumeUrl ? await CV.findOne({url:profile.resumeUrl}) : null;
  if (profileCv && !profileCv.active) {
    await CV.updateMany({ _id:{ $ne:profileCv._id }, active:true }, { $set:{active:false} });
    await CV.updateOne({ _id:profileCv._id }, { $set:{active:true} });
  } else if (!profileCv && !activeAlready) {
    const latest = await CV.findOne().sort({uploadedAt:-1,createdAt:-1});
    if (latest) await CV.updateOne({ _id:latest._id }, { $set:{active:true} });
  }
}

const router=Router();
function idOr400(id){if(!mongoose.isValidObjectId(id))throw Object.assign(new Error('Invalid item id'),{status:400});return id;}
function safeSnapshot(item){const value=item.toObject?item.toObject():{...item};delete value._id;delete value.__v;return value;}
async function cleanupReplacedStorage(){/* Keep replaced objects while a content revision may reference them. Managed storage objects are removed only when their trash revision is permanently deleted. */}
function snapshotStorageUrls(type,snapshot){return(storageFields[type]||[]).flatMap(field=>Array.isArray(snapshot?.[field])?snapshot[field]:[snapshot?.[field]]).filter(value=>typeof value==='string'&&value.trim());}

router.get('/public',async(_req,res,next)=>{try{const[profile,projects,skills,education,experience,achievements,certificates,socials,settings,cvs,gallery]=await Promise.all([Profile.findOne().lean(),Project.find({published:true}).sort({featured:-1,createdAt:-1}).lean(),Skill.find({published:true}).sort({sortOrder:1}).lean(),Education.find({published:true}).sort({startYear:-1}).lean(),Experience.find({published:true}).sort({startDate:-1}).lean(),Achievement.find({published:true}).sort({year:-1}).lean(),Certificate.find({published:true}).sort({issueDate:-1}).lean(),SocialLink.find({enabled:true}).sort({sortOrder:1}).lean(),SiteSettings.findOne().lean(),CV.find({active:true}).sort({uploadedAt:-1,createdAt:-1}).lean(),Media.find({published:true,type:{$in:['gallery','image']}}).sort({createdAt:-1}).lean()]);res.json({profile,projects,skills,education,experience,achievements,certificates,socials,settings,cvs,gallery});}catch(e){next(e);}});
router.use(requireAdmin);

router.get('/export',async(_req,res,next)=>{try{const data={exportedAt:new Date().toISOString(),version:'1.0',collections:{}};for(const[type,Model]of Object.entries(models))data.collections[type]=await Model.find().lean();res.setHeader('Content-Type','application/json');res.setHeader('Content-Disposition',`attachment; filename="arcange-portfolio-backup-${new Date().toISOString().slice(0,10)}.json"`);res.json(data);}catch(e){next(e);}});

router.get('/trash',async(req,res,next)=>{try{const rows=await ContentRevision.find({operation:'DELETE'}).sort({createdAt:-1}).limit(Math.min(Number(req.query.limit)||100,200)).lean();res.json(rows);}catch(e){next(e);}});
router.post('/trash/:revisionId/restore',async(req,res,next)=>{try{idOr400(req.params.revisionId);const revision=await ContentRevision.findOne({_id:req.params.revisionId,operation:'DELETE'});if(!revision)return res.status(404).json({error:'Trash item not found'});const Model=models[revision.type];if(!Model)return res.status(400).json({error:'Unknown content type'});const restored=await Model.create(revision.snapshot);await audit(req,'CREATE',revision.type,`${labels[revision.type]} restored`,restored._id,{restoredFrom:String(revision._id)});await ContentRevision.findByIdAndDelete(revision._id);res.status(201).json(restored);}catch(e){next(e);}});
router.delete('/trash/:revisionId/permanent',async(req,res,next)=>{try{idOr400(req.params.revisionId);const revision=await ContentRevision.findOne({_id:req.params.revisionId,operation:'DELETE'});if(!revision)return res.status(404).json({error:'Trash item not found'});const imageUrls=snapshotStorageUrls(revision.type,revision.snapshot);for(const url of imageUrls){try{await deleteStorageObject(url);}catch(error){console.error(`Permanent trash storage cleanup failed for ${revision.type}:`,error.message);}}await ContentRevision.deleteMany({type:revision.type,resourceId:revision.resourceId});await audit(req,'DELETE_PERMANENTLY',revision.type,`${labels[revision.type]} permanently deleted`,revision.resourceId,{trashId:String(revision._id),storageDeleted:imageUrls.length});res.status(204).end();}catch(e){next(e);}});

router.get('/:type/:id/revisions',async(req,res,next)=>{try{if(!models[req.params.type])return res.status(404).json({error:'Unknown content type'});idOr400(req.params.id);res.json(await ContentRevision.find({type:req.params.type,resourceId:req.params.id}).sort({createdAt:-1}).limit(50).lean());}catch(e){next(e);}});
router.post('/:type/:id/revisions/:revisionId/restore',async(req,res,next)=>{try{const{type,id,revisionId}=req.params;const Model=models[type];if(!Model)return res.status(404).json({error:'Unknown content type'});idOr400(id);idOr400(revisionId);const revision=await ContentRevision.findOne({_id:revisionId,type,resourceId:id,operation:'UPDATE'});if(!revision)return res.status(404).json({error:'Revision not found'});const current=await Model.findById(id);if(!current)return res.status(404).json({error:'Item not found'});await ContentRevision.create({type,resourceId:id,operation:'UPDATE',snapshot:safeSnapshot(current),actorId:req.user._id,actorEmail:req.user.email});const restored=await Model.findByIdAndUpdate(id,revision.snapshot,{new:true,runValidators:true});await audit(req,'UPDATE',type,`${labels[type]} restored from revision`,id,{revisionId:String(revision._id)});res.json(restored);}catch(e){next(e);}});
router.get('/:type',async(req,res,next)=>{try{const type=req.params.type;const Model=models[type];if(!Model)return res.status(404).json({error:'Unknown content type'});if(type==='education')await ensureEducationRecords();if(type==='cvs')await ensureCvRecords();const limit=Math.min(Math.max(Number(req.query.limit)||200,1),500);const skip=Math.max(Number(req.query.skip)||0,0);const [items,total]=await Promise.all([Model.find().sort({sortOrder:1,createdAt:-1}).skip(skip).limit(limit).lean(),Model.countDocuments()]);res.set('X-Total-Count',String(total));res.set('X-Has-More',String(skip+items.length<total));res.json(items);}catch(e){next(e);}});
router.post('/:type',async(req,res,next)=>{try{const Model=models[req.params.type];if(!Model)return res.status(404).json({error:'Unknown content type'});validateContentPayload(req.params.type,req.body);const item=await Model.create(req.body);const action=req.params.type==='settings'?'SETTINGS_CHANGE':'CREATE';await audit(req,action,req.params.type,req.params.type==='settings'?'Settings changed':`${labels[req.params.type]} created`,item._id,{fields:Object.keys(req.body)});res.status(201).json(item);}catch(e){next(e);}});
router.patch('/:type/:id',async(req,res,next)=>{try{const Model=models[req.params.type];if(!Model)return res.status(404).json({error:'Unknown content type'});idOr400(req.params.id);validateContentPayload(req.params.type,req.body);const before=await Model.findById(req.params.id);if(!before)return res.status(404).json({error:'Item not found'});await ContentRevision.create({type:req.params.type,resourceId:req.params.id,operation:'UPDATE',snapshot:safeSnapshot(before),actorId:req.user._id,actorEmail:req.user.email});const item=await Model.findByIdAndUpdate(req.params.id,req.body,{new:true,runValidators:true});await cleanupReplacedStorage(req.params.type,before,req.body);const action=req.params.type==='settings'?'SETTINGS_CHANGE':'UPDATE';await audit(req,action,req.params.type,req.params.type==='settings'?'Settings changed':`${labels[req.params.type]} edited`,item._id,{fields:Object.keys(req.body)});res.json(item);}catch(e){next(e);}});
router.delete('/:type/:id',async(req,res,next)=>{try{const Model=models[req.params.type];if(!Model)return res.status(404).json({error:'Unknown content type'});idOr400(req.params.id);const item=await Model.findById(req.params.id);if(!item)return res.status(404).json({error:'Item not found'});const revision=await ContentRevision.create({type:req.params.type,resourceId:req.params.id,operation:'DELETE',snapshot:safeSnapshot(item),actorId:req.user._id,actorEmail:req.user.email});await Model.findByIdAndDelete(req.params.id);await audit(req,'DELETE',req.params.type,`${labels[req.params.type]} deleted`,req.params.id,{trashId:String(revision._id),storageRetained:true});res.status(204).end();}catch(e){next(e);}});
export default router;
