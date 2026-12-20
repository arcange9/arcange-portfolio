import { useEffect,useMemo,useState } from 'react';
import { ShieldCheck,LogOut,User,FolderKanban,Wrench,GraduationCap,Award,Image as ImageIcon,FileText,Settings,Link as LinkIcon,Plus,Trash2,Pencil,RefreshCw,Palette,Save,Eye,Upload,History,Archive,RotateCcw,Activity,MousePointerClick,Mail,Download,BarChart3,Inbox,Check,Code2 } from 'lucide-react';
import { API,contentApi,siteApi,uploadApi,auditApi,authApi,analyticsApi,contactApi } from './api';
import SkillLogo from '../../../packages/shared/src/SkillLogo.jsx';
import './styles.css';
const modules=[['Overview','overview',ShieldCheck],['Messages','messages',Inbox],['Profile','profiles',User],['Projects','projects',FolderKanban],['Skills','skills',Wrench],['Education','education',GraduationCap],['Experience','experience',GraduationCap],['Achievements','achievements',Award],['Certificates','certificates',Award],['Gallery','media',ImageIcon],['CV','cvs',FileText],['Social Links','socials',LinkIcon],['Settings','settings',Settings],['Audit Logs','audit',History],['Trash','trash',Archive]];
const mediaTypes=['gallery','image','banner'];
const MAX_IMAGE_BYTES=20*1024*1024;
const IMAGE_ACCEPT='image/*,.tif,.tiff,.heic,.heif,.avif';
const verifiedEducationHistory=[
 {institution:'Apaper International School',program:'Primary 1–2',level:'Primary Education',startYear:2016,endYear:2017,description:'Primary 1 and Primary 2.',featured:false,published:true},
 {institution:'Indatwa Nursery & Primary',program:'Primary 3–6',level:'Primary Education',startYear:2018,endYear:2022,description:'Completed Primary 3 through Primary 6.',featured:false,published:true},
 {institution:'École Secondaire Kaduha',program:'Secondary 1–3',level:'General Secondary Education',startYear:2022,endYear:2025,description:'Completed Secondary 1 through Secondary 3.',featured:false,published:true},
 {institution:'Karenge Adventist Secondary School',program:'Computer Systems & Architecture — Level 3',level:'Level 3 (L3)',startYear:2025,endYear:2026,description:'Studied Computer Systems & Architecture at Level 3.',featured:true,published:true}
];
let educationSeedPromise=null;
async function ensureVerifiedEducationRecords(){
 if(educationSeedPromise)return educationSeedPromise;
 educationSeedPromise=(async()=>{
  let items=await contentApi.list('education');
  const existing=new Set(items.map(item=>String(item.institution||'').trim().toLowerCase()+'|'+String(item.program||'').trim().toLowerCase()));
  const missing=verifiedEducationHistory.filter(item=>!existing.has(item.institution.toLowerCase()+'|'+item.program.toLowerCase()));
  for(const item of missing)await contentApi.create('education',item);
  if(missing.length)items=await contentApi.list('education');
  return items;
 })();
 try{return await educationSeedPromise;}finally{educationSeedPromise=null;}
}
async function ensureProfileCvRecord(resumeUrl){
 if(!resumeUrl)return null;
 const entries=await contentApi.list('cvs');
 const matching=entries.find(item=>item.url===resumeUrl);
 for(const item of entries){
  if(item.active!==false&&item.url!==resumeUrl){
   await contentApi.update('cvs',item._id,{active:false});
  }
 }
 if(matching){
  if(matching.active===false)await contentApi.update('cvs',matching._id,{active:true});
  return matching;
 }
 const version=(entries.length+1)+'.0';
 return contentApi.create('cvs',{
  title:'Curriculum Vitae',
  url:resumeUrl,
  version,
  uploadedAt:new Date().toISOString(),
  active:true
 });
}
const skillCategories=['Programming Languages','Web Development','AI & Machine Learning','Mobile Applications','Desktop Applications','Databases','Embedded Systems & IoT','Computer Hardware','Networking','Cybersecurity','Cloud & DevOps','Design & CAD','Digital Electronics','Developer Tools','Operating Systems','IT Support & Troubleshooting','Other'];

const starterSkillCatalog=[
 ['Python','Programming Languages','python'],['HTML5','Web Development','html5'],['C','Programming Languages','c'],
 ['AI Integration','AI & Machine Learning','openai'],['C++','Programming Languages','cplusplus'],['React.js','Web Development','react'],
 ['Java','Programming Languages','java'],['MongoDB','Databases','mongodb'],['JavaScript','Programming Languages','javascript'],
 ['Embedded Systems','Embedded Systems & IoT','arduino'],['SQL','Programming Languages','mysql'],['SOLIDWORKS (theory)','Design & CAD','solidworks'],
 ['CSS3','Web Development','css3'],['Prompt Engineering','AI & Machine Learning','openai'],['Digital Electronics','Digital Electronics','arduino'],
 ['Computer Hardware','Computer Hardware',''],
 ['Node.js','Web Development','nodedotjs'],['Express.js','Web Development','express'],
 ['Retrieval-Augmented Generation (RAG)','AI & Machine Learning','openai'],
 ['MySQL','Databases','mysql'],['Embedded Firmware','Embedded Systems & IoT','arduino'],
 ['Arduino','Embedded Systems & IoT','arduino'],['LED & LCD Interfacing','Embedded Systems & IoT','arduino'],
 ['Sensor Integration','Embedded Systems & IoT','arduino'],['Digital Electronics','Digital Electronics','arduino'],
 ['Computer Hardware','Computer Hardware',''],['PC Assembly & Configuration','Computer Hardware',''],
 ['Computer Refurbishment','Computer Hardware',''],['SOLIDWORKS','Design & CAD','solidworks'],
 ['3D Enclosure Design','Design & CAD','solidworks'],['Electron.js','Desktop Applications','electron'],
 ['Git','Developer Tools','git'],['GitHub','Developer Tools','github'],
 ['Windows','Operating Systems','windows'],['Linux','Operating Systems','linux'],
 ['IT Support & Troubleshooting','IT Support & Troubleshooting','']
].map(([name,category,icon],sortOrder)=>({name,category,icon,level:0,published:true,sortOrder})).filter((item,index,all)=>all.findIndex(other=>other.name.toLowerCase()===item.name.toLowerCase())===index);
const projectCategories=['Web Development','AI & Machine Learning','Mobile Applications','Desktop Applications','Embedded Systems & IoT','Hardware & Electronics','Education','Developer Tools','Other'];
const fields={
 profiles:[['name','Name','text',true],['title','Professional title','text'],['shortBio','Short bio','textarea'],['longBio','Full biography','textarea'],['photoUrl','Profile photo','url'],['location','Location','text'],['email','Email','email'],['phone','Phone','text'],['resumeUrl','Resume / CV PDF','url']],
 projects:[['title','Project name','text',true],['slug','Slug','text',true],['description','Short description','textarea'],['fullDescription','Full project description','textarea'],['imageUrl','Cover image','url'],['galleryImages','Project gallery images','images'],['technologies','Technologies (comma separated)','text'],['features','Key features (one per line)','textarea'],['challenges','Challenges / implementation notes','textarea'],['outcomes','Results / outcomes','textarea'],['githubUrl','GitHub repository URL','url'],['liveUrl','Live demo URL','url'],['category','Project field','select',false,projectCategories],['status','Status','text'],['featured','Featured','checkbox'],['published','Published','checkbox']],
 skills:[['name','Technology / skill name','text',true],['category','Classification','select',true,skillCategories],['icon','Logo slug (Simple Icons)','text'],['level','Level (0-100)','number'],['published','Published','checkbox'],['sortOrder','Order','number']],
 education:[['institution','Institution','text',true],['program','Program','text',true],['level','Level','text'],['startYear','Start year','number'],['endYear','End year','number'],['description','Description','textarea'],['featured','Featured','checkbox'],['published','Published','checkbox']],
 experience:[['organization','Organization','text',true],['role','Role','text',true],['type','Type','text'],['startDate','Start date','date'],['endDate','End date','date'],['description','Description','textarea'],['technologies','Technologies (comma separated)','text'],['url','URL','url'],['published','Published','checkbox']],
 achievements:[['title','Achievement title','text',true],['organization','Organization','text'],['year','Year','number'],['description','Description','textarea'],['link','Link','url'],['imageUrl','Achievement image','url'],['published','Published','checkbox']],
 certificates:[['title','Certificate title','text',true],['issuer','Issuer','text'],['issueDate','Issue date','date'],['credentialId','Credential ID','text'],['credentialUrl','Credential URL','url'],['imageUrl','Certificate image','url'],['published','Published','checkbox']],
 media:[['name','Photo title','text',true],['url','Photo image','url',true],['type','Gallery placement','select',true,mediaTypes],['alt','Alt text','text'],['folder','Folder','text'],['size','Size (bytes)','number'],['mimeType','MIME type','text'],['published','Published','checkbox']],
 cvs:[['title','CV title','text'],['url','CV PDF file','url',true],['version','Version','text'],['uploadedAt','Uploaded date','date'],['active','Active','checkbox']],
 socials:[['platform','Platform','text',true],['label','Label','text'],['url','URL','url',true],['icon','Icon name','text'],['enabled','Enabled','checkbox'],['sortOrder','Order','number']]
};
const siteSectionLabels={about:'About',skills:'Skills',projects:'Projects',gallery:'Gallery',education:'Education',experience:'Experience',achievements:'Achievements',certificates:'Certificates',contact:'Contact'};
const siteSectionIds=Object.keys(siteSectionLabels);
const defaultSiteControls={sections:Object.fromEntries(siteSectionIds.map(id=>[id,true])),sectionOrder:siteSectionIds,previewCounts:{skills:6,projects:3,gallery:3,education:3,experience:3,achievements:3,certificates:3},effects:{threeD:true,scrollAnimations:true,pointerParallax:true,particleField:true,intensity:0.7},showHero:true,showFooter:true,showAllSocials:true,showTechTicker:true,showStats:true};
const colorDefaults={primary:'#10B981',secondary:'#F59E0B',accent:'#10B981',background:'#09090B',surface:'#18181B',text:'#F4F4F5',muted:'#A1A1AA'};const uploadableKeys=new Set(['photoUrl','imageUrl']);const clearableKeys=new Set(['photoUrl','imageUrl','url','resumeUrl']);
function normalizeValue(key,value){if(['technologies','features'].includes(key))return Array.isArray(value)?value.join('\n'):(value||'');if(key==='galleryImages')return Array.isArray(value)?value.join('\n'):(value||'');if(['featured','published','enabled','active'].includes(key))return value!==false;if(key.endsWith('Date')&&value)return String(value).slice(0,10);return value??'';}

function Editor({type,initial,onSaved,onCancel}){
 const definition=fields[type]||[];
 const[form,setForm]=useState(()=>{const values=Object.fromEntries(definition.map(([k])=>[k,normalizeValue(k,initial?.[k])]));if(type==='media'&&!initial)values.type='gallery';return values;});
 const[saving,setSaving]=useState(false),[uploading,setUploading]=useState('');
 const set=(k,v)=>setForm(p=>({...p,[k]:v}));
 async function handleImageUpload(k,e){
  const file=e.target.files?.[0];e.target.value='';if(!file)return;
  if(file.size>MAX_IMAGE_BYTES){alert('Each image must be 20 MB or smaller.');return;}
  setUploading(k);
  try{
   const scope=type==='media'?'gallery':type==='projects'?'projects':type==='profiles'?'profiles':type==='achievements'?'achievements':type==='certificates'?'certificates':'portfolio';
   const r=await uploadApi.image(file,scope);set(k,r.url);
   if(type==='media'){set('name',form.name||file.name.replace(/\.[^.]+$/,''));set('type',form.type||'gallery');set('folder',r.folder);set('mimeType',r.mimeType);set('size',r.size);}
  }catch(x){alert(x.message)}finally{setUploading('');}
 }
 async function handleProjectGalleryUpload(e){
  const files=Array.from(e.target.files||[]);e.target.value='';
  if(!files.length)return;
  const current=String(form.galleryImages||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const remaining=Math.max(0,30-current.length);
  if(!remaining){alert('This project already has the maximum of 30 gallery images.');return;}
  const selected=files.slice(0,remaining);
  if(files.length>remaining)alert('Only the first '+remaining+' files will be added to stay within the 30-image limit.');
  setUploading('galleryImages');
  const uploadedUrls=[];
  const failed=[];
  try{
   for(const file of selected){
    if(file.size>MAX_IMAGE_BYTES){failed.push(file.name+': image is larger than 20 MB');continue;}
    try{
     const result=await uploadApi.image(file,'projects');
     uploadedUrls.push(result.url);
    }catch(error){failed.push(file.name+': '+error.message);}
   }
   if(uploadedUrls.length)set('galleryImages',[...current,...uploadedUrls].join('\n'));
   if(failed.length)alert('Some images could not be uploaded:\n'+failed.join('\n'));
  }finally{setUploading('');}
 }
 async function handlePdfUpload(k,e){
  const file=e.target.files?.[0];e.target.value='';if(!file)return;
  const filename=file.name.toLowerCase();const isPdf=file.type==='application/pdf'||filename.endsWith('.pdf');const isDocx=file.type==='application/vnd.openxmlformats-officedocument.wordprocessingml.document'||filename.endsWith('.docx');
  if(!isPdf&&!isDocx){alert('Choose a PDF or DOCX file for your CV.');return;}
  if(file.size>10*1024*1024){alert('CV file must be 10 MB or smaller.');return;}
  setUploading(k);
  try{
   const r=await uploadApi.file(file);set(k,r.url);
   if(type==='profiles'&&k==='resumeUrl')await ensureProfileCvRecord(r.url);
   if(type==='cvs'){set('uploadedAt',new Date().toISOString().slice(0,10));if(!form.title)set('title','Curriculum Vitae');if(!form.version)set('version','1.0');set('active',true);}
  }catch(x){alert(x.message)}finally{setUploading('');}
 }
 async function save(e){
  e.preventDefault();setSaving(true);
  try{
   const body={...form};
   if(body.technologies!==undefined)body.technologies=String(body.technologies).split(',').map(x=>x.trim()).filter(Boolean);
   if(body.features!==undefined)body.features=String(body.features).split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
   if(body.galleryImages!==undefined)body.galleryImages=String(body.galleryImages).split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
   for(const k of ['startYear','endYear','year','sortOrder','size'])if(body[k]==='')delete body[k];else if(body[k]!==undefined)body[k]=Number(body[k]);
   if(type==='skills'&&body.level!==undefined)body.level=Number(body.level);
   if(type==='education'&&body.level!==undefined)body.level=String(body.level).trim();
   for(const k of ['startDate','endDate','issueDate','uploadedAt'])if(body[k]==='')delete body[k];
   if(initial)await contentApi.update(type,initial._id,body);else await contentApi.create(type,body);
   if(type==='profiles'&&body.resumeUrl){
    try{await ensureProfileCvRecord(body.resumeUrl);}
    catch(cvError){alert('Profile saved, but the CV manager could not be updated: '+cvError.message);}
   }
   onSaved();
  }catch(x){alert(x.message)}finally{setSaving(false);}
 }
 return <form className="editor" onSubmit={save}>
  <div className="editor-heading"><div><p className="eyebrow">CMS EDITOR</p><h3>{initial?'Edit':'Add'} {type}</h3></div>{initial&&<span className="editor-badge">Database synced</span>}</div>
  {definition.map(([k,l,t,r,options])=>{
   const fieldId='field-'+type+'-'+k;
   const imageUpload=uploadableKeys.has(k)||(type==='media'&&k==='url');
   const pdfUpload=(type==='cvs'&&k==='url')||(type==='profiles'&&k==='resumeUrl');
   const canClear=clearableKeys.has(k);
   if(t==='checkbox')return <label className="check" key={k}><input type="checkbox" checked={!!form[k]} onChange={e=>set(k,e.target.checked)}/>{l}</label>;
   if(t==='images')return <div className="editor-field project-gallery-editor" key={k}>
    <label htmlFor={fieldId}>{l}</label>
    <textarea id={fieldId} rows={4} value={form[k]} onChange={e=>set(k,e.target.value)} placeholder="Uploaded image URLs appear here, one per line. You can also paste image URLs."/>
    <label className="upload-btn project-gallery-upload"><ImageIcon size={14}/>{uploading===k?'Uploading images…':'Upload multiple images'}<input type="file" accept={IMAGE_ACCEPT} multiple hidden disabled={!!uploading} onChange={handleProjectGalleryUpload}/></label>
    <small className="field-help">{String(form[k]||'').split(/\r?\n/).filter(x=>x.trim()).length} gallery images · Maximum 30 · Each image up to 20 MB</small>
    {String(form[k]||'').split(/\r?\n/).filter(x=>x.trim()).length>0&&<div className="project-gallery-preview">{String(form[k]).split(/\r?\n/).filter(x=>x.trim()).map((url,index)=><div key={url+index}><img src={url} alt={'Project gallery '+(index+1)} loading="lazy"/><button type="button" onClick={()=>set('galleryImages',String(form.galleryImages).split(/\r?\n/).filter(x=>x.trim()!==url).join('\n'))} aria-label="Remove project image"><Trash2 size={13}/></button></div>)}</div>}
   </div>;
   return <div className="editor-field" key={k}>
    <label htmlFor={fieldId}>{l}</label>
    {t==='textarea'?<textarea id={fieldId} value={form[k]} onChange={e=>set(k,e.target.value)} required={r}/>
    :t==='select'?<select id={fieldId} value={form[k]} onChange={e=>set(k,e.target.value)} required={r}><option value="">Choose a category</option>{form[k]&&!(options||[]).includes(form[k])&&<option value={form[k]}>{form[k]} (current)</option>}{(options||[]).map(option=><option key={option} value={option}>{option}</option>)}</select>
    :<div className="input-with-upload">
      <input id={fieldId} type={t} value={form[k]} onChange={e=>set(k,e.target.value)} required={r}/>
      {(imageUpload||pdfUpload)&&<span className="upload-actions">
       {imageUpload&&<label className="upload-btn"><Upload size={14}/>{uploading===k?'Uploading…':'Upload image'}<input type="file" accept={IMAGE_ACCEPT} onChange={e=>handleImageUpload(k,e)} disabled={!!uploading} hidden/></label>}
       {pdfUpload&&<label className="upload-btn"><FileText size={14}/>{uploading===k?'Uploading PDF…':'Upload CV file'}<input type="file" accept="application/pdf,.pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.docx" onChange={e=>handlePdfUpload(k,e)} disabled={!!uploading} hidden/></label>}
       {canClear&&form[k]&&<button type="button" className="clear-image" onClick={()=>set(k,'')} disabled={!!uploading}>Remove</button>}
      </span>}
      {imageUpload&&form[k]&&<div className="admin-photo-preview"><img src={form[k]} alt={form.alt||form.name||l+' preview'} loading="lazy" onError={e=>{e.currentTarget.style.display='none'}}/><div><strong>Photo preview</strong><small>{form.name||form.alt||'Uploaded image'}</small></div></div>}
      {pdfUpload&&form[k]&&<a className="file-preview-link" href={form[k]} target="_blank" rel="noreferrer">Open uploaded CV file ↗</a>}
      {type==='skills'&&k==='icon'&&<small className="field-help">Enter a Simple Icons slug, e.g. python, react, arduino, mongodb or figma.</small>}
     </div>}
    {type==='skills'&&k==='icon'&&<div className="skill-logo-preview"><SkillLogo name={form.name} icon={form.icon} size={38}/><span>Logo preview for {form.name||'your technology'}</span></div>}
   </div>;
  })}
  <p className="upload-note">{type==='cvs'||type==='profiles'?'CV documents are uploaded as PDF or DOCX files to Supabase Storage. Maximum 10 MB.':'Images up to 20 MB are accepted and converted to optimized WebP for consistent browser display. Supported source formats include JPEG, PNG, WebP, GIF, AVIF, HEIF/HEIC and TIFF where the deployed decoder supports them. SVG and non-image files are blocked for security. Files are cleaned up when replaced or permanently deleted.'}</p>
  <div className="editor-actions"><button type="button" onClick={onCancel}>Cancel</button><button className="save" disabled={saving||!!uploading}>{saving?'Saving…':'Save changes'}</button></div>
 </form>;
}
function SettingsEditor({initial,onSaved}){
 const[form,setForm]=useState(()=>{
  const saved=initial?.siteControls||{};
  return {
   siteName:initial?.siteName||'',
   tagline:initial?.tagline||'',
   copyrightText:initial?.copyrightText||'All rights reserved.',
   copyrightStartYear:initial?.copyrightStartYear||new Date().getFullYear(),
   autoUpdateCopyrightYear:initial?.autoUpdateCopyrightYear!==false,
   seoTitle:initial?.seoTitle||'',
   seoDescription:initial?.seoDescription||'',
   colors:{...colorDefaults,...initial?.colors},
   siteControls:{...defaultSiteControls,...saved,sections:{...defaultSiteControls.sections,...saved.sections},previewCounts:{...defaultSiteControls.previewCounts,...saved.previewCounts,skills:6},effects:{...defaultSiteControls.effects,...saved.effects},sectionOrder:Array.isArray(saved.sectionOrder)&&saved.sectionOrder.length===siteSectionIds.length?saved.sectionOrder:defaultSiteControls.sectionOrder}
  };
 });
 const[saving,setSaving]=useState(false);
 const update=(k,v)=>setForm(f=>({...f,[k]:v}));
 const updateColor=(k,v)=>setForm(f=>({...f,colors:{...f.colors,[k]:v}}));
 const updateControls=(key,value)=>setForm(f=>({...f,siteControls:{...f.siteControls,[key]:value}}));
 const updateNested=(group,key,value)=>setForm(f=>({...f,siteControls:{...f.siteControls,[group]:{...f.siteControls[group],[key]:value}}}));
 const moveSection=(id,direction)=>setForm(f=>{
  const order=[...f.siteControls.sectionOrder];const index=order.indexOf(id);const next=index+direction;
  if(index<0||next<0||next>=order.length)return f;
  [order[index],order[next]]=[order[next],order[index]];
  return {...f,siteControls:{...f.siteControls,sectionOrder:order}};
 });
 async function save(e){
  e.preventDefault();setSaving(true);
  try{await siteApi.save(initial?._id,form);onSaved();}
  catch(x){alert(x.message);}
  finally{setSaving(false);}
 }
 const controls=form.siteControls;
 return <form className="editor settings-editor full-site-settings" onSubmit={save}>
  <div className="settings-title"><Palette/><div><h3>Website & Admin Theme</h3><p>Manage the public website appearance, content layout and interactive effects from one place.</p></div></div>
  <div className="settings-control-card">
   <div><p className="eyebrow">01 / BRAND & SEO</p><h3>Identity and search appearance</h3></div>
   <label>Site name<input value={form.siteName} onChange={e=>update('siteName',e.target.value)}/></label>
   <label>Tagline<input value={form.tagline} onChange={e=>update('tagline',e.target.value)}/></label>
   <label>Copyright text<input value={form.copyrightText} onChange={e=>update('copyrightText',e.target.value)}/></label>
   <label>Copyright start year<input type="number" value={form.copyrightStartYear} onChange={e=>update('copyrightStartYear',Number(e.target.value))}/></label>
   <label className="check"><input type="checkbox" checked={form.autoUpdateCopyrightYear} onChange={e=>update('autoUpdateCopyrightYear',e.target.checked)}/> Automatically use current year</label>
   <label>SEO title<input value={form.seoTitle} onChange={e=>update('seoTitle',e.target.value)}/></label>
   <label>SEO description<textarea value={form.seoDescription} onChange={e=>update('seoDescription',e.target.value)}/></label>
   <div className="color-grid">{Object.entries(form.colors).map(([k,v])=><label key={k}><span>{k}</span><div className="color-input"><input type="color" value={v} onChange={e=>updateColor(k,e.target.value)}/><input value={v} onChange={e=>updateColor(k,e.target.value)}/></div></label>)}</div>
  </div>
  <div className="settings-control-card">
   <div><p className="eyebrow">02 / PAGE CONTENT</p><h3>Section visibility and order</h3><p className="settings-hint">Turn sections on or off and change their order on the public homepage.</p></div>
   <div className="settings-section-toggles">{siteSectionIds.map(id=><label className="settings-toggle" key={id}><span>{siteSectionLabels[id]}</span><input type="checkbox" checked={controls.sections[id]!==false} onChange={e=>updateNested('sections',id,e.target.checked)}/></label>)}</div>
   <div className="settings-order-list"><strong>Homepage order</strong>{controls.sectionOrder.map((id,index)=><div className="settings-order-row" key={id}><span className="settings-order-number">{String(index+1).padStart(2,'0')}</span><span>{siteSectionLabels[id]}</span><div><button type="button" aria-label={'Move '+siteSectionLabels[id]+' up'} disabled={index===0} onClick={()=>moveSection(id,-1)}>↑</button><button type="button" aria-label={'Move '+siteSectionLabels[id]+' down'} disabled={index===controls.sectionOrder.length-1} onClick={()=>moveSection(id,1)}>↓</button></div></div>)}</div>
   <div className="settings-preview-counts"><strong>Visible item counts before “View all”</strong><div className="settings-count-grid">{Object.entries(controls.previewCounts).map(([key,value])=><label key={key}>{siteSectionLabels[key]||key}<input type="number" min={key==='skills'?6:1} max={key==='skills'?6:3} value={key==='skills'?6:value} onChange={e=>updateNested('previewCounts',key,key==='skills'?6:Math.min(3,Math.max(1,Number(e.target.value)||1)))}/></label>)}</div><p className="settings-hint">The homepage shows six skill cards and up to three items in other preview sections. Full collections are available on their dedicated pages.</p></div>
   <div className="settings-global-toggles">
    <label className="settings-toggle"><span>Show homepage hero</span><input type="checkbox" checked={controls.showHero!==false} onChange={e=>updateControls('showHero',e.target.checked)}/></label>
    <label className="settings-toggle"><span>Show website footer</span><input type="checkbox" checked={controls.showFooter!==false} onChange={e=>updateControls('showFooter',e.target.checked)}/></label>
    <label className="settings-toggle"><span>Show every enabled social link</span><input type="checkbox" checked={controls.showAllSocials!==false} onChange={e=>updateControls('showAllSocials',e.target.checked)}/></label>
    <label className="settings-toggle"><span>Show animated technology ticker</span><input type="checkbox" checked={controls.showTechTicker!==false} onChange={e=>updateControls('showTechTicker',e.target.checked)}/></label>
    <label className="settings-toggle"><span>Show homepage statistics</span><input type="checkbox" checked={controls.showStats!==false} onChange={e=>updateControls('showStats',e.target.checked)}/></label>
   </div>
  </div>
  <div className="settings-control-card">
   <div><p className="eyebrow">03 / INTERACTION & 3D</p><h3>Three.js and motion controls</h3><p className="settings-hint">The 3D scene is optimized for desktop and scales down on smaller devices.</p></div>
   <div className="settings-global-toggles">
    <label className="settings-toggle"><span>Enable Three.js 3D hero scene</span><input type="checkbox" checked={controls.effects.threeD!==false} onChange={e=>updateNested('effects','threeD',e.target.checked)}/></label>
    <label className="settings-toggle"><span>Animate sections as visitors scroll</span><input type="checkbox" checked={controls.effects.scrollAnimations!==false} onChange={e=>updateNested('effects','scrollAnimations',e.target.checked)}/></label>
    <label className="settings-toggle"><span>Enable pointer parallax</span><input type="checkbox" checked={controls.effects.pointerParallax!==false} onChange={e=>updateNested('effects','pointerParallax',e.target.checked)}/></label>
    <label className="settings-toggle"><span>Enable 3D particle field</span><input type="checkbox" checked={controls.effects.particleField!==false} onChange={e=>updateNested('effects','particleField',e.target.checked)}/></label>
   </div>
   <label className="settings-intensity">3D animation intensity <strong>{Math.round((Number(controls.effects.intensity)||0)*100)}%</strong><input type="range" min="0" max="1" step="0.05" value={controls.effects.intensity??0.7} onChange={e=>updateNested('effects','intensity',Number(e.target.value))}/></label>
  </div>
  <div className="editor-actions"><button type="submit" className="save" disabled={saving}><Save size={15}/>{saving?'Saving…':'Save all website controls'}</button></div>
 </form>;
}
function AnalyticsOverview({summary,days,onDaysChange,loading,error}){const cards=[{label:'Page views',value:summary?.pageViews??'—',Icon:Eye},{label:'Project views',value:summary?.projectViews??'—',Icon:Activity},{label:'Contact clicks',value:summary?.contactClicks??'—',Icon:Mail},{label:'CV downloads',value:summary?.cvDownloads??'—',Icon:Download}];const trend=summary?.trend||[];const maxViews=Math.max(1,...trend.map(x=>Number(x.pageViews)||0));return <section className="analytics-panel"><div className="analytics-heading"><div><p className="eyebrow">AUDIENCE INSIGHTS</p><h2>Portfolio analytics</h2><small>Engagement recorded by your public website.</small></div><label className="analytics-range">Period<select value={days} onChange={e=>onDaysChange(Number(e.target.value))}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select></label></div>{error&&<p className="analytics-error" role="status">{error}. Analytics will appear when the API is available.</p>}<div className="analytics-metrics">{cards.map(({label,value,Icon})=><article className="analytics-metric" key={label}><span className="analytics-icon"><Icon size={17}/></span><span>{label}</span><strong>{loading?'…':value}</strong></article>)}</div><div className="analytics-lower"><article className="analytics-chart"><div className="analytics-subheading"><div><p className="eyebrow">TRAFFIC TREND</p><h3>Daily page views</h3></div><BarChart3 size={19}/></div>{loading?<p className="analytics-empty">Loading activity…</p>:trend.length?<div className="analytics-bars" role="img" aria-label="Daily page views bar chart">{trend.map((day,index)=><div className="analytics-bar-column" key={day.date||index} title={`${day.date}: ${day.pageViews} page views`}><span className="analytics-bar-value" style={{height:`${Math.max(5,(Number(day.pageViews)||0)/maxViews*100)}%`}}/><small>{trend.length<=14?(day.date||'').slice(5):index%5===0?(day.date||'').slice(5):''}</small></div>)}</div>:<p className="analytics-empty">No traffic data for this period yet. Visit your public website to start collecting events.</p>}</article><article className="analytics-top"><div className="analytics-subheading"><div><p className="eyebrow">POPULAR CONTENT</p><h3>Top projects</h3></div><MousePointerClick size={19}/></div>{summary?.topProjects?.length?<ol>{summary.topProjects.map((project,index)=><li key={project.target||index}><span><b>{index+1}.</b> {project.target||'Untitled project'}</span><strong>{project.count}</strong></li>)}</ol>:<p className="analytics-empty">Project views will appear here as visitors explore your work.</p>}</article></div><p className="analytics-footnote">Analytics are approximate event counts, not unique visitors. No personal visitor profiles are displayed.</p></section>}
function SystemHealth(){
 const[health,setHealth]=useState({state:'checking',database:'checking'});
 const[checkedAt,setCheckedAt]=useState(null);
 const[refreshing,setRefreshing]=useState(false);
 const check=async()=>{
  setRefreshing(true);
  try{
   const response=await fetch(API+'/api/health',{method:'GET',credentials:'include',cache:'no-store'});
   const result=await response.json().catch(()=>({}));
   if(!response.ok||result.ok!==true)throw new Error(result.database||'API unavailable');
   setHealth({state:'online',database:result.database||'connected',uptime:result.uptimeSeconds});
  }catch(error){setHealth({state:'offline',database:'unavailable',message:error.message});}
  finally{setCheckedAt(new Date());setRefreshing(false);}
 };
 useEffect(()=>{check();const timer=setInterval(check,60000);return()=>clearInterval(timer);},[]);
 return <section className="system-health" aria-live="polite">
  <div className="system-health-heading"><div><p className="eyebrow">BACKEND STATUS</p><h3>System health</h3><small>Live checks against the portfolio API and database.</small></div><button type="button" className="icon-btn" onClick={check} disabled={refreshing}><RefreshCw size={15}/></button></div>
  <div className="system-health-grid">
   <article><span className={'health-dot '+health.state}/><div><strong>Portfolio API</strong><small>{health.state==='checking'?'Checking connection…':health.state==='online'?'Online and responding':'Unavailable'}</small></div><b className={health.state}>{health.state==='online'?'ONLINE':health.state==='offline'?'OFFLINE':'CHECKING'}</b></article>
   <article><span className={'health-dot '+(health.database==='connected'?'online':health.database==='checking'?'checking':'offline')}/><div><strong>MongoDB</strong><small>{health.database==='connected'?'Database connection active':health.database==='checking'?'Checking database…':'Database connection unavailable'}</small></div><b className={health.database==='connected'?'online':health.database==='checking'?'checking':'offline'}>{health.database==='connected'?'CONNECTED':health.database==='checking'?'CHECKING':'DISCONNECTED'}</b></article>
  </div>
  <p className="system-health-footnote">{checkedAt?'Last checked '+checkedAt.toLocaleTimeString():health.message||'Waiting for first health check.'}</p>
 </section>;
}
const actionLabel={CREATE:'Created',UPDATE:'Edited',DELETE:'Deleted',DELETE_PERMANENTLY:'Permanently deleted',UPLOAD:'Uploaded',LOGIN:'Login',LOGOUT:'Logout',SETTINGS_CHANGE:'Settings changed'};
export default function App(){const[user,setUser]=useState(null),[active,setActive]=useState('Overview'),[data,setData]=useState([]),[busy,setBusy]=useState(false),[editing,setEditing]=useState(null),[settings,setSettings]=useState(null),[settingsLoaded,setSettingsLoaded]=useState(false),[revisions,setRevisions]=useState(null),[analytics,setAnalytics]=useState(null),[analyticsDays,setAnalyticsDays]=useState(30),[analyticsLoading,setAnalyticsLoading]=useState(false),[analyticsError,setAnalyticsError]=useState(''),[messages,setMessages]=useState([]),[messagesError,setMessagesError]=useState(''),[loginEmail,setLoginEmail]=useState(''),[loginToken,setLoginToken]=useState(''),[loginError,setLoginError]=useState(''),[loginBusy,setLoginBusy]=useState(false),[showToken,setShowToken]=useState(false),[googleEnabled,setGoogleEnabled]=useState(false),[googleChecked,setGoogleChecked]=useState(false),[googleStatusError,setGoogleStatusError]=useState(''),[tokenEnabled,setTokenEnabled]=useState(false),[galleryFolderFilter,setGalleryFolderFilter]=useState('All'),[collectionCounts,setCollectionCounts]=useState({}),[loadError,setLoadError]=useState('');const current=modules.find(x=>x[0]===active)||modules[0];const type=current[1];async function handleTokenLogin(event){
 event.preventDefault();
 setLoginError('');
 if(!tokenEnabled){setLoginError('Token sign-in is not enabled on the API. Set ADMIN_ACCESS_TOKEN in Render to a random value of at least 32 characters, then redeploy the API.');return;}
 if(loginToken.trim().length<32){setLoginError('Your private access token must contain at least 32 characters. This is not your Google account password.');return;}
 if(loginToken.trim().length>512){setLoginError('The access token is too long.');return;}
 setLoginBusy(true);
 try{
  const result=await authApi.login(loginEmail.trim(),loginToken.trim());
  setUser(result.user);
  setLoginToken('');
 }catch(error){
  setLoginError(error.message||'Unable to sign in. Check your email and access token.');
 }finally{
  setLoginBusy(false);
 }
}
useEffect(()=>{
 const error=new URLSearchParams(window.location.search).get('error');
 if(error==='unauthorized')setLoginError('Google sign-in was not authorized. Use the configured Admin Google account.');
 else if(error==='google-disabled')setLoginError('Google sign-in is not enabled on the API. Use your private access token.');
 fetch(`${API}/api/auth/providers`,{cache:'no-store',headers:{Accept:'application/json'}})
  .then(async response=>{
   const providers=await response.json().catch(()=>null);
   if(!response.ok)throw new Error('The API returned HTTP '+response.status);
   if(!providers||typeof providers.google!=='boolean')throw new Error('The API returned an unexpected provider status.');
   setGoogleEnabled(providers.google);
   setTokenEnabled(providers.token===true);
  })
  .catch(()=>{setGoogleStatusError('The API could not confirm sign-in providers. The Render API may be unavailable or its deployment may have failed. Check the API service and VITE_API_URL; this message does not prove that Google credentials are missing.');setTokenEnabled(false);})
  .finally(()=>setGoogleChecked(true));
},[]);
async function handleGalleryBatchUpload(event){
 const files=Array.from(event.target.files||[]);event.target.value='';
 if(!files.length)return;
 if(files.length>20){alert('Upload up to 20 images per batch. You can run another batch for additional photos.');return;}
 setBusy(true);
 let saved=0;let failed=0;let currentFolder='';
 for(const file of files){
  let uploaded=null;
  if(file.size>MAX_IMAGE_BYTES){failed+=1;continue;}
  try{
   uploaded=await uploadApi.image(file,'gallery');
   currentFolder=uploaded.folder||currentFolder;
   const name=file.name.replace(/\.[^.]+$/,'').slice(0,160)||'Gallery photo';
   await contentApi.create('media',{name,url:uploaded.url,type:'gallery',alt:name,folder:uploaded.folder||new Date().toISOString().slice(0,10),size:uploaded.size,mimeType:uploaded.mimeType,published:true});
   saved+=1;
  }catch(error){
   failed+=1;
   if(uploaded?.url){try{await uploadApi.remove(uploaded.url)}catch{}}
  }
 }
 try{setData(await contentApi.list('media'));setGalleryFolderFilter(currentFolder||'All');}
 catch(error){alert('Uploads were stored, but the Gallery list could not refresh: '+error.message);}
 setBusy(false);
 alert('Gallery upload finished: '+saved+' saved'+(failed?', '+failed+' failed':'')+'. Folder: '+(currentFolder||'today')+'.');
}
async function importProfileCv(){
 setBusy(true);
 try{
  const profiles=await contentApi.list('profiles');
  const profile=profiles[0];
  if(!profile?.resumeUrl){alert('No CV file is saved in Profile → Resume / CV. Upload your PDF or DOCX there first, then save Profile.');return;}
  await ensureProfileCvRecord(profile.resumeUrl);
  setData(await contentApi.list('cvs'));
  alert('Your Profile CV is now available in the CV manager and active on the public portfolio.');
 }catch(error){alert('Unable to sync the Profile CV: '+error.message);}
 finally{setBusy(false);}
}
async function syncCurrentWebsiteContent(){
 if(!confirm('Import missing website defaults into the CMS? Existing records will be kept. This includes the profile, projects, skills, education, experience, social links and site settings.'))return;
 setBusy(true);
 try{
  const result=await contentApi.bootstrap();
  setData(await contentApi.list(type==='overview'?'projects':type));
  alert(result.message+' Created: '+Object.entries(result.created||{}).map(([key,value])=>key+' '+value).join(', ')+'.');
  setActive('Projects');
 }catch(error){alert('Unable to sync current website content: '+error.message);}
 finally{setBusy(false);}
}
const load=async()=>{
 if(['overview','settings','audit','trash','messages'].includes(type))return;
 setBusy(true);setLoadError('');
 try{
  let items=await contentApi.list(type);
  if(type==='education')items=await ensureVerifiedEducationRecords();
  if(type==='cvs'){
   const profiles=await contentApi.list('profiles');
   if(profiles[0]?.resumeUrl)await ensureProfileCvRecord(profiles[0].resumeUrl);
   items=await contentApi.list('cvs');
  }
  setData(items);setCollectionCounts(current=>({...current,[type]:items.length}));
 }catch(error){
  setLoadError(error.message);
  if(type==='education'){
   try{setData(await contentApi.list('education'));}catch{}
   alert('Unable to load or import verified Education records: '+error.message);
  }else alert(error.message);
 }finally{setBusy(false);}
};useEffect(()=>{fetch(`${API}/api/auth/me`,{credentials:'include'}).then(r=>r.ok?r.json():Promise.reject()).then(d=>setUser(d.user)).catch(()=>setUser(null))},[]);useEffect(()=>{if(user){loadSettings();load();if(type==='audit')auditApi.list().then(setData).catch(x=>alert(x.message));if(type==='trash')contentApi.trash().then(setData).catch(x=>alert(x.message));if(type==='messages')contactApi.list().then(setMessages).catch(x=>setMessagesError(x.message))}},[user,active]);useEffect(()=>{if(!user)return;let alive=true;setAnalyticsLoading(true);analyticsApi.summary(analyticsDays).then(result=>{if(alive){setAnalytics(result);setAnalyticsError('')}}).catch(error=>{if(alive)setAnalyticsError(error.message)}).finally(()=>{if(alive)setAnalyticsLoading(false)});return()=>{alive=false}},[user,analyticsDays]);const loadSettings=()=>siteApi.get().then(value=>{setSettings(value||{});setSettingsLoaded(true)}).catch(()=>setSettingsLoaded(true));
async function refreshCollectionCounts(){
 const types=['profiles','projects','skills','education','experience','achievements','certificates','media','cvs','socials'];
 const results=await Promise.allSettled(types.map(async contentType=>[contentType,await contentApi.list(contentType)]));
 setCollectionCounts(current=>{
  const next={...current};
  for(const result of results)if(result.status==='fulfilled')next[result.value[0]]=result.value[1].length;
  return next;
 });
}
useEffect(()=>{if(user)refreshCollectionCounts().catch(()=>{});},[user]);
const rows=useMemo(()=>data,[data]);
const mediaGroups=useMemo(()=>{
 const grouped=new Map();
 for(const item of data){
  const folder=String(item.folder||(item.createdAt?new Date(item.createdAt).toISOString().slice(0,10):'Unfiled')).trim()||'Unfiled';
  if(!grouped.has(folder))grouped.set(folder,[]);
  grouped.get(folder).push(item);
 }
 return [...grouped.entries()].sort((a,b)=>b[0].localeCompare(a[0]));
},[data]);
const visibleMediaGroups=useMemo(()=>galleryFolderFilter==='All'?mediaGroups:mediaGroups.filter(([folder])=>folder===galleryFolderFilter),[mediaGroups,galleryFolderFilter]);const theme={...colorDefaults,...settings?.colors};const themeStyle={'--primary':theme.primary,'--secondary':theme.secondary,'--accent':theme.accent,'--bg':theme.background,'--surface':theme.surface,'--text':theme.text,'--muted':theme.muted};if(!user)return <main className="login" style={themeStyle}><div className="login-card token-login-card"><div className="shield"><ShieldCheck/></div><p className="eyebrow">ARCANGE ADMIN · SECURE ACCESS</p><h1>Private workspace.</h1><p>Sign in with your authorized Google account or use your private access token.</p>{!googleChecked&&<p className="google-login-status" role="status">Checking Google sign-in availability…</p>}{googleChecked&&googleStatusError&&<p className="google-login-status google-login-status-error" role="status">{googleStatusError}</p>}{googleChecked&&!googleStatusError&&googleEnabled&&<a className="google-login-button" href={`${API}/api/auth/google`}><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11.1c-.5 2.5-1.9 4.7-4.1 6.1v5h6.6c3.9-3.6 6-8.8 6-14.8z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.2A20 20 0 0 0 24 44z"/><path fill="#FBBC05" d="M12.6 27.8a12 12 0 0 1 0-7.6V15H5.8a20 20 0 0 0 0 18z"/><path fill="#EA4335" d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.8A19.5 19.5 0 0 0 24 4 20 20 0 0 0 5.8 15l6.8 5.2C14.2 15.4 18.7 12 24 12z"/></svg><span>Continue with Google</span></a>}{googleChecked&&!googleStatusError&&!googleEnabled&&<p className="google-login-status" role="status">The API reports that Google sign-in is disabled. Check that GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are both set on Render, then redeploy the API.</p>}{googleChecked&&!googleStatusError&&!tokenEnabled&&<p className="google-login-status" role="status">Token sign-in is disabled because ADMIN_ACCESS_TOKEN is missing or shorter than 32 characters on Render. Google sign-in can still work independently.</p>}<div className="login-divider"><span>OR USE ACCESS TOKEN</span></div><form className="token-login-form" onSubmit={handleTokenLogin} autoComplete="off"><label htmlFor="admin-email">Admin email</label><input id="admin-email" name="admin-login-email-entry" type="email" value={loginEmail} onChange={event=>setLoginEmail(event.target.value)} placeholder="Enter your authorized admin email" autoComplete="off" autoCapitalize="none" spellCheck="false" maxLength={254} required/><label htmlFor="admin-token">Private access token <span className="token-label-note">(not your Google password)</span></label><div className="token-input-row"><input id="admin-token" name="admin-access-token-entry" type={showToken?'text':'password'} value={loginToken} onChange={event=>setLoginToken(event.target.value)} placeholder="Paste your 32+ character access token" autoComplete="off" autoCapitalize="none" spellCheck="false" maxLength={512} required/><button type="button" className="token-visibility" onClick={()=>setShowToken(value=>!value)}>{showToken?'Hide':'Show'}</button></div><small className="token-length-hint">{loginToken.trim().length}/32 characters entered · Minimum 32 required</small>{loginError&&<p className="token-login-error" role="alert">{loginError}</p>}<button className="token-login-submit" type="submit" disabled={loginBusy}>{loginBusy?'Verifying access…':'Access admin panel'}</button></form><p className="token-login-hint">Use the private token created for this Admin service. It is checked by the API and is not saved in this browser.</p><a className="back" href="https://arcange-portfolio.vercel.app">← Back to portfolio</a></div></main>;
 async function remove(id){if(!confirm('Delete this item? It will be moved to Trash and can be restored.'))return;try{await contentApi.remove(type,id);load()}catch(x){alert(x.message)}}async function showRevisions(row){try{setRevisions(await contentApi.revisions({type,id:row._id}))}catch(x){alert(x.message)}}async function restore(id){if(!confirm('Restore this item?'))return;try{await contentApi.restore(id);setData(await contentApi.trash())}catch(x){alert(x.message)}}async function permanentDelete(id){if(!confirm('PERMANENTLY DELETE this item? This cannot be undone. Any managed image stored in Supabase will also be deleted.'))return;try{await contentApi.permanentDelete(id);setData(await contentApi.trash())}catch(x){alert(x.message)}}async function addStarterSkills(){
 const existingByName=new Map(rows.map(item=>[String(item.name||'').trim().toLowerCase(),item]));
 const missing=starterSkillCatalog.filter(item=>!existingByName.has(item.name.toLowerCase()));
 const legacy=starterSkillCatalog.filter(item=>{
  const saved=existingByName.get(item.name.toLowerCase());
  return saved && /^(technology|other)$/i.test(String(saved.category||'').trim());
 });
 if(!missing.length&&!legacy.length){alert('Your skill catalogue is already categorized.');return;}
 if(!confirm('Add '+missing.length+' missing skills and categorize '+legacy.length+' older default entries? Your custom names, levels and publication settings will be preserved.'))return;
 setBusy(true);let added=0,updated=0;
 try{
  for(const item of legacy){
   const saved=existingByName.get(item.name.toLowerCase());
   const patch={category:item.category};
   if(!saved.icon&&item.icon)patch.icon=item.icon;
   await contentApi.update('skills',saved._id,patch);
   updated+=1;
  }
  for(const item of missing){await contentApi.create('skills',item);added+=1;}
  alert('Added '+added+' skills and updated '+updated+' legacy categories. All entries remain editable.');
  setData(await contentApi.list('skills'));
 }catch(error){
  alert('Added '+added+' skills and updated '+updated+' categories before an error: '+error.message);
  try{setData(await contentApi.list('skills'))}catch{}
 }
 finally{setBusy(false);}
}
async function addEducationHistory(){
 const existing=new Set(rows.map(item=>(String(item.institution||'').trim().toLowerCase()+'|'+String(item.program||'').trim().toLowerCase())));
 const missing=verifiedEducationHistory.filter(item=>!existing.has(item.institution.toLowerCase()+'|'+item.program.toLowerCase()));
 if(!missing.length){alert('Your verified education history is already in the CMS.');return;}
 setBusy(true);let added=0;
 try{
  for(const item of missing){await contentApi.create('education',item);added+=1;}
  setData(await contentApi.list('education'));
  alert('Added '+added+' verified education records. You can now edit each record in the Education panel.');
 }catch(error){alert('Added '+added+' records before an error: '+error.message);try{setData(await contentApi.list('education'))}catch{}}
 finally{setBusy(false);}
}
async function updateProfessionalStory(){
 const existing=rows[0];
 const extra='My work goes beyond software, AI and data. I also work with computer hardware, computer system assembly and refurbishment, digital electronics, embedded systems and firmware, Arduino-based sensor projects, LED and LCD interfacing, and electronics enclosure design. I am also the Founder & CEO of Umusingi Labs, an early-stage technology venture focused on building in AI, machine learning and software engineering.';
 const base=String(existing?.longBio||existing?.shortBio||'I am a Computer Systems & Architecture student interested in software development, AI and practical technology.');
 const longBio=base.toLowerCase().includes('umusingi labs')?base:base.trim()+'\n\n'+extra;
 const shortBio='Computer Systems & Architecture student working across software, AI, data and computer hardware. Founder & CEO of Umusingi Labs.';
 const body={name:existing?.name||'Mukamyi Izere Arcange',title:'Computer Systems & Architecture Student • Software, AI & Hardware • Founder & CEO, Umusingi Labs',shortBio,longBio};
 if(!confirm('Update your public profile story to include computer hardware, your broader technical work and your Founder & CEO role at Umusingi Labs? Your existing biography will be retained and the new paragraph appended if it is not already present.'))return;
 setBusy(true);
 try{
  if(existing)await contentApi.update('profiles',existing._id,body);
  else await contentApi.create('profiles',body);
  setData(await contentApi.list('profiles'));
  alert('Your professional story has been updated.');
 }catch(error){alert('Unable to update your profile: '+error.message)}
 finally{setBusy(false)}
}
 async function downloadBackup(){
 try{
  const backup=await contentApi.exportBackup();
  const blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const anchor=document.createElement('a');
  anchor.href=url;
  anchor.download='arcange-portfolio-backup-'+new Date().toISOString().slice(0,10)+'.json';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
 }catch(error){alert('Unable to create backup: '+error.message);}
}
const messagesView=active==='Messages'?<div className="module"><div className="module-head"><div><p className="eyebrow">CONTACT INBOX</p><h3>Messages</h3><small>{messages.filter(x=>!x.isRead).length} unread · {messages.length} total</small></div><button className="icon-btn" onClick={()=>contactApi.list().then(setMessages).catch(x=>setMessagesError(x.message))}><RefreshCw size={16}/></button></div>{messagesError&&<p className="inbox-error">{messagesError}</p>}{messages.length?<div className="message-list">{messages.map(message=><article className={`inbox-message ${message.isRead?'read':'unread'}`} key={message._id}><div className="inbox-message-top"><div><span className="message-status">{message.isRead?'READ':'NEW'}</span><h3>{message.subject}</h3><p>{message.name} · <a href={`mailto:${message.email}`}>{message.email}</a></p></div><time>{new Date(message.createdAt).toLocaleString()}</time></div><p className="inbox-message-body">{message.message}</p><div className="inbox-actions"><a href={`mailto:${encodeURIComponent(message.email)}?subject=${encodeURIComponent('Re: '+message.subject)}`}>Reply by email</a><button onClick={async()=>{try{const updated=await contactApi.markRead(message._id,!message.isRead);setMessages(items=>items.map(item=>item._id===updated._id?updated:item))}catch(error){setMessagesError(error.message)}}}><Check size={14}/>{message.isRead?'Mark unread':'Mark as read'}</button></div></article>)}</div>:<div className="empty small"><h3>Your inbox is clear</h3><p>Messages sent through the public contact form will appear here.</p></div>}</div>:null;const auditView=active==='Audit Logs'?<div className="module"><div className="module-head"><div><p className="eyebrow">SECURITY HISTORY</p><h3>Audit Logs</h3><small>Every important admin action is recorded.</small></div><button className="icon-btn" onClick={()=>auditApi.list().then(setData)}><RefreshCw size={16}/></button></div><div className="table">{rows.map(x=><div className="row" key={x._id}><div><strong>{actionLabel[x.action]||x.action} · {x.resource}</strong><small>{x.description} — {x.actorEmail}</small></div><span className="status on">{new Date(x.createdAt).toLocaleString()}</span><small>{x.ip||'—'}</small></div>)}</div></div>:active==='Trash'?<div className="module"><div className="module-head"><div><p className="eyebrow">RECOVERY</p><h3>Trash</h3><small>Deleted content can be restored or permanently removed.</small></div><button className="icon-btn" onClick={()=>contentApi.trash().then(setData)}><RefreshCw size={16}/></button></div><div className="table">{rows.length?rows.map(x=><div className="row" key={x._id}><div><strong>{x.type} deleted</strong><small>By {x.actorEmail} · {new Date(x.createdAt).toLocaleString()}</small></div><div className="row-actions"><button className="add" onClick={()=>restore(x._id)} title="Restore"><RotateCcw size={15}/> Restore</button><button className="delete-forever" onClick={()=>permanentDelete(x._id)} title="Permanently delete"><Trash2 size={15}/> Delete forever</button></div></div>):<div className="empty small"><h3>Trash is empty</h3></div>}</div></div>:null;
 return <div className="dashboard" style={themeStyle}><aside><div className="brand">ARCANGE<span>.</span></div><p className="admin-label">ADMIN PANEL</p><nav>{modules.map(([name,_t,Icon])=><button className={active===name?'active':''} onClick={()=>{setActive(name);setEditing(null);setData([]);setLoadError('');setRevisions(null)}} key={name}><Icon size={17}/><span className="nav-label">{name}</span>{collectionCounts[_t]!==undefined&&<small className="nav-count">{collectionCounts[_t]}</small>}</button>)}</nav><div className="side-user"><img src={user.photo||''} alt=""/><div><strong>{user.name}</strong><small>{user.email}</small></div></div></aside><section className="main"><header><div><p className="eyebrow">SECURE CMS</p><h2>{active}</h2></div><div className="header-actions"><button className="backup-btn" onClick={downloadBackup}><Download size={15}/> Backup JSON</button><a href="https://arcange-portfolio.vercel.app" target="_blank" rel="noreferrer" className="view-site"><Eye size={15}/> View site</a><button className="logout" onClick={async()=>{try{await authApi.logout()}finally{location.reload()}}}><LogOut size={16}/> Logout</button></div></header><div className="content">{active==='Overview'?<div className="overview"><div className="welcome"><div><p className="eyebrow">WELCOME BACK</p><h1>Control your digital identity.</h1><p>Authenticated as <strong>{user.email}</strong>. Secure changes, revisions and audit history are enabled.</p><button type="button" className="add sync-defaults-button" onClick={syncCurrentWebsiteContent} disabled={busy}><RefreshCw size={14}/> Import current website content</button></div><ShieldCheck size={80}/></div><AnalyticsOverview summary={analytics} days={analyticsDays} onDaysChange={setAnalyticsDays} loading={analyticsLoading} error={analyticsError}/><SystemHealth/></div>:active==='Settings'?(!settingsLoaded?<p>Loading settings…</p>:<SettingsEditor initial={settings||{}} onSaved={()=>loadSettings()}/>):active==='Messages'?messagesView:auditView||active==='Trash'?auditView:<div className="module"><div className="module-head"><div><p className="eyebrow">CONTENT MANAGER</p><h3>{active}</h3><small>Changes here are used by the public portfolio · {rows.length} records loaded.</small></div><div><button className="icon-btn" onClick={load}><RefreshCw size={16}/></button>{type==='skills'&&<button className="icon-btn" onClick={addStarterSkills} disabled={busy} title="Add categorized starter skill set"><Code2 size={16}/> Starter skills</button>}{type==='education'&&<button className="icon-btn" onClick={addEducationHistory} disabled={busy} title="Add my known education history"><GraduationCap size={16}/> Add my education</button>}{type==='profiles'&&<button className="icon-btn" onClick={updateProfessionalStory} disabled={busy} title="Add hardware and Umusingi Labs to my profile"><User size={16}/> Update my story</button>}{type==='media'&&<label className="add gallery-batch-upload"><ImageIcon size={15}/> Upload images<input type="file" accept={IMAGE_ACCEPT} multiple hidden disabled={busy} onChange={handleGalleryBatchUpload}/></label>}{type==='cvs'&&<button className="icon-btn" onClick={importProfileCv} disabled={busy} title="Import an existing CV from Profile"> <FileText size={15}/> Import profile CV</button>}<button className="add" onClick={()=>setEditing('new')}><Plus size={16}/> Add</button></div></div>{editing?<Editor type={type} initial={editing==='new'?null:editing} onSaved={()=>{setEditing(null);load()}} onCancel={()=>setEditing(null)}/>:busy?<p>Loading…</p>:loadError&&rows.length===0?<div className="empty small load-error-state"><h3>Could not load {active.toLowerCase()}</h3><p>{loadError}</p><button className="icon-btn" onClick={load}><RefreshCw size={14}/> Retry loading</button></div>:rows.length===0?<div className="empty small"><h3>No {active.toLowerCase()} yet</h3><p>{type==='cvs'?'Use Add to upload a PDF or DOCX CV, or import the CV saved in Profile.':type==='media'?'Upload multiple images to automatically organize them in today’s Gallery folder.':'Use Add to create your first entry.'}</p></div>:type==='media'?<div className="gallery-folder-manager"><div className="gallery-folder-toolbar"><label>Folder<select value={galleryFolderFilter} onChange={e=>setGalleryFolderFilter(e.target.value)}><option value="All">All folders ({rows.length})</option>{mediaGroups.map(([folder,items])=><option key={folder} value={folder}>{folder} ({items.length})</option>)}</select></label><span>{mediaGroups.length} folders · {rows.length} images</span></div>{visibleMediaGroups.map(([folder,items])=><section className="gallery-folder-group" key={folder}><div className="gallery-folder-heading"><div><FolderKanban size={16}/><strong>{folder}</strong></div><small>{items.length} {items.length===1?'image':'images'}</small></div><div className="gallery-admin-grid">{items.map(row=><article className="gallery-admin-card" key={row._id}><img src={row.url} alt={row.alt||row.name||'Gallery photo'} loading="lazy"/><div className="gallery-admin-card-info"><strong>{row.name||'Untitled image'}</strong><small>{row.type||'gallery'} · {row.published===false?'Draft':'Published'}</small><small>{row.mimeType||'image'} · {row.size?Math.ceil(row.size/1024)+' KB':''}</small></div><div className="row-actions"><button onClick={()=>showRevisions(row)} title="Revision history"><History size={14}/></button><button onClick={()=>setEditing(row)} title="Edit"><Pencil size={14}/></button><button onClick={()=>remove(row._id)} title="Delete"><Trash2 size={14}/></button></div></article>)}</div></section>)}</div>:<div className="table">{rows.map(row=><div className="row" key={row._id}><div className="row-main">{(type==='media'||type==='profiles'||type==='projects'||type==='achievements'||type==='certificates')&&(row.url||row.photoUrl||row.imageUrl)&&<img className="admin-row-thumbnail" src={row.url||row.photoUrl||row.imageUrl} alt={row.alt||row.name||row.title||'Uploaded photo'} loading="lazy" onError={e=>{e.currentTarget.style.visibility='hidden'}}/>}{type==='skills'&&<SkillLogo name={row.name} icon={row.icon} size={38}/>}<div><strong>{row.title||row.name||row.institution||row.organization||row.platform||row.program||'Untitled'}</strong><small>{type==='skills'?(row.category||'Other')+' · '+(row.level??0)+'% skill level':type==='projects'?[row.category,row.status,(row.galleryImages?.length||0)+' gallery images',(row.technologies?.length||0)+' technologies'].filter(Boolean).join(' · '):type==='education'?[row.level,row.startYear&&row.endYear?row.startYear+'–'+row.endYear:''].filter(Boolean).join(' · '):type==='media'?[row.folder||(row.createdAt?new Date(row.createdAt).toISOString().slice(0,10):'Unfiled'),row.mimeType].filter(Boolean).join(' · '):type==='cvs'?[row.version,row.originalName,row.mimeType,row.size?Math.ceil(row.size/1024)+' KB':'',row.uploadedAt?new Date(row.uploadedAt).toLocaleDateString():''].filter(Boolean).join(' · '):row.description||row.longBio||row.url||'No description'}</small></div></div><span className={(row.published??row.enabled??row.active??true)?'status on':'status'}>{(row.published??row.enabled??row.active??true)?'Published':'Draft'}</span><div className="row-actions">{type==='projects'&&row.githubUrl&&<a className="icon-btn" href={row.githubUrl} target="_blank" rel="noreferrer" title="Open GitHub repository">GitHub</a>}{type==='projects'&&row.liveUrl&&<a className="icon-btn" href={row.liveUrl} target="_blank" rel="noreferrer" title="Open live demo">Live</a>}{type==='cvs'&&row.url&&<a className="icon-btn cv-open-link" href={row.url} target="_blank" rel="noreferrer" title="Preview or download CV"><Eye size={15}/> Preview</a>}<button onClick={()=>showRevisions(row)} title="Revision history"><History size={15}/></button><button onClick={()=>setEditing(row)} title="Edit"><Pencil size={15}/></button><button onClick={()=>remove(row._id)} title="Delete"><Trash2 size={15}/></button></div></div>)}</div>}</div>}{revisions&&<div className="modal-backdrop" onClick={()=>setRevisions(null)}><div className="modal" onClick={e=>e.stopPropagation()}><h3><History size={18}/> Revision history</h3>{revisions.length?revisions.map(r=><div className="revision" key={r._id}><strong>{r.operation==='UPDATE'?'Previous version':'Deleted version'}</strong><small>{new Date(r.createdAt).toLocaleString()} · {r.actorEmail}</small></div>):<p>No revisions recorded.</p>}<button onClick={()=>setRevisions(null)}>Close</button></div></div>}</div></section></div>;
}
