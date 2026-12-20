const URL_FIELDS=new Set(['photoUrl','resumeUrl','imageUrl','githubUrl','liveUrl','url','link','credentialUrl']);
const STRING_LIMITS={name:160,title:200,slug:120,shortBio:500,longBio:10000,description:10000,fullDescription:16000,challenges:10000,outcomes:10000,technologies:80,category:80,status:80,institution:200,program:200,level:80,organization:200,role:200,type:80,startDate:40,endDate:40,platform:80,label:120,icon:120,alt:300,folder:160,mimeType:100,version:50,originalName:255,mimeType:100,credentialId:200,issueDate:40,uploadedAt:40,email:254,phone:40,siteName:160,tagline:300,copyrightText:300,seoTitle:200,seoDescription:500,accent:80,location:200};
const BOOLEAN_FIELDS=new Set(['published','featured','enabled','active','autoUpdateCopyrightYear']);
const INTEGER_FIELDS=new Set(['sortOrder','startYear','endYear','year','size','copyrightStartYear']);
const STRUCTURED_FIELDS=new Set(['technologies','features','galleryImages','colors','siteControls']);
const ALLOWED={profiles:['name','title','shortBio','longBio','photoUrl','location','email','phone','resumeUrl'],projects:['title','slug','description','fullDescription','imageUrl','galleryImages','technologies','features','challenges','outcomes','githubUrl','liveUrl','category','status','featured','published'],skills:['name','category','level','icon','published','sortOrder'],education:['institution','program','level','startYear','endYear','description','featured','published'],experience:['organization','role','type','startDate','endDate','description','technologies','url','published'],achievements:['title','organization','year','description','link','imageUrl','published'],certificates:['title','issuer','issueDate','credentialId','credentialUrl','imageUrl','published'],media:['name','url','type','alt','folder','size','mimeType','published'],cvs:['title','url','version','uploadedAt','originalName','mimeType','size','active'],socials:['platform','label','url','icon','enabled','sortOrder'],settings:['siteName','tagline','copyrightText','copyrightStartYear','autoUpdateCopyrightYear','accent','seoTitle','seoDescription','colors','siteControls']};
const STRING_FIELDS=new Set(Object.values(ALLOWED).flat().filter(key=>!BOOLEAN_FIELDS.has(key)&&!INTEGER_FIELDS.has(key)&&!STRUCTURED_FIELDS.has(key)));
const HEX=/^#[0-9a-fA-F]{6}$/;const EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;const PHONE=/^[+0-9()\- .]{7,40}$/;const SLUG=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export function isValidEmailAddress(value){return typeof value==='string'&&value.length<=254&&EMAIL.test(value);}

function bad(message){throw Object.assign(new Error(message),{status:400});}
function validDate(value,field){if(value&&Number.isNaN(Date.parse(String(value))))bad(`${field} must be a valid date`);}
function validateColors(colors){if(!colors||typeof colors!=='object'||Array.isArray(colors))bad('colors must be an object');for(const [key,value] of Object.entries(colors)){if(!['primary','secondary','accent','background','surface','text','muted'].includes(key))bad(`Unknown color: ${key}`);if(typeof value!=='string'||!HEX.test(value))bad(`${key} must be a valid 6-digit hex color`);}}

const SITE_SECTIONS=['about','skills','projects','gallery','education','experience','achievements','certificates','contact'];
const PREVIEW_KEYS=['skills','projects','gallery','education','experience','achievements','certificates'];
function validateSiteControls(value){
 if(!value||typeof value!=='object'||Array.isArray(value))bad('siteControls must be an object');
 const allowed=['sections','sectionOrder','previewCounts','effects','showHero','showFooter','showAllSocials','showTechTicker','showStats'];
 for(const key of Object.keys(value))if(!allowed.includes(key))bad('Unknown siteControls field: '+key);
 for(const key of ['showHero','showFooter','showAllSocials','showTechTicker','showStats'])if(value[key]!==undefined&&typeof value[key]!=='boolean')bad(key+' must be boolean');
 if(value.sections!==undefined){
  if(!value.sections||typeof value.sections!=='object'||Array.isArray(value.sections))bad('sections must be an object');
  for(const [key,flag] of Object.entries(value.sections)){if(!SITE_SECTIONS.includes(key))bad('Unknown website section: '+key);if(typeof flag!=='boolean')bad('Section visibility values must be boolean');}
 }
 if(value.sectionOrder!==undefined){
  if(!Array.isArray(value.sectionOrder)||value.sectionOrder.length!==SITE_SECTIONS.length||new Set(value.sectionOrder).size!==SITE_SECTIONS.length||value.sectionOrder.some(key=>!SITE_SECTIONS.includes(key)))bad('sectionOrder must contain each website section exactly once');
 }
 if(value.previewCounts!==undefined){
  if(!value.previewCounts||typeof value.previewCounts!=='object'||Array.isArray(value.previewCounts))bad('previewCounts must be an object');
  for(const [key,count] of Object.entries(value.previewCounts)){if(!PREVIEW_KEYS.includes(key))bad('Unknown preview count: '+key);const maxCount=key==='skills'?6:3;if(!Number.isInteger(Number(count))||Number(count)<1||Number(count)>maxCount)bad(key+' preview count must be between 1 and '+maxCount);}
 }
 if(value.effects!==undefined){
  if(!value.effects||typeof value.effects!=='object'||Array.isArray(value.effects))bad('effects must be an object');
  const effectKeys=['threeD','scrollAnimations','pointerParallax','particleField','intensity'];
  for(const key of Object.keys(value.effects))if(!effectKeys.includes(key))bad('Unknown effect: '+key);
  for(const key of ['threeD','scrollAnimations','pointerParallax','particleField'])if(value.effects[key]!==undefined&&typeof value.effects[key]!=='boolean')bad(key+' must be boolean');
  if(value.effects.intensity!==undefined&&(!Number.isFinite(Number(value.effects.intensity))||Number(value.effects.intensity)<0||Number(value.effects.intensity)>1))bad('effects intensity must be between 0 and 1');
 }
}

export function validateContentPayload(type,payload={}){
 if(!payload||typeof payload!=='object'||Array.isArray(payload))bad('Invalid request body');const allowed=ALLOWED[type];if(!allowed)bad('Unknown content type');
 for(const [key,value] of Object.entries(payload)){
  if(!allowed.includes(key))bad(`Unknown field: ${key}`);if(value===null)continue;
  if(key==='colors'){validateColors(value);continue;}if(key==='siteControls'){validateSiteControls(value);continue;}
  if(key==='level'&&type==='education'&&typeof value!=='string')bad('level must be a string for education records');
  if(key==='level'&&type==='skills'&&(!Number.isInteger(Number(value))||Number(value)<0||Number(value)>100))bad('level must be a whole number from 0 to 100 for skills');
  if(key!=='level'&&STRING_FIELDS.has(key)&&typeof value!=='string')bad(key+' must be a string');
  if(typeof value==='string'){if(value.length>(STRING_LIMITS[key]||5000))bad(key+' is too long');if(URL_FIELDS.has(key)&&value)validateSafeUrl(value,key);if(key==='slug'&&!SLUG.test(value))bad('slug must contain only lowercase letters and numbers and hyphens');if(key==='email'&&value&&!EMAIL.test(value))bad('email must be valid');if(key==='phone'&&value&&!PHONE.test(value))bad('phone contains invalid characters');}
  if(BOOLEAN_FIELDS.has(key)&&typeof value!=='boolean')bad(key+' must be boolean');
  if(INTEGER_FIELDS.has(key)){if(!Number.isInteger(Number(value))||Number(value)<0)bad(key+' must be a valid non-negative integer');if(key==='size'&&type==='media'&&Number(value)>20*1024*1024)bad('Media file must be 20 MB or smaller');if(key==='size'&&type==='cvs'&&Number(value)>10*1024*1024)bad('CV file must be 10 MB or smaller');if(!(key==='size'&&(type==='media'||type==='cvs'))&&Number(value)>100000)bad(key+' must be a valid non-negative integer');}
  if(['technologies','features'].includes(key)&&(!Array.isArray(value)||value.length>40||value.some(v=>typeof v!=='string'||v.length>240)))bad(key+' must be an array of short strings');
  if(key==='galleryImages'&&(!Array.isArray(value)||value.length>30||value.some(v=>typeof v!=='string'||v.length>2048)))bad('galleryImages must be an array of up to 30 image URLs');
  if(key==='galleryImages')for(const url of value)validateSafeUrl(url,'Gallery image URL');
  if(key==='colors')validateColors(value);
  if(key==='siteControls')validateSiteControls(value);
  if(key.endsWith('Date')||['issueDate','uploadedAt'].includes(key))validDate(value,key);
 }
 if(type==='skills'&&payload.level!==undefined&&(!Number.isInteger(Number(payload.level))||Number(payload.level)<0||Number(payload.level)>100))bad('Skill level must be 0-100');if(type==='media'&&payload.size!==undefined&&Number(payload.size)>20*1024*1024)bad('Media file must be 20 MB or smaller');return payload;
}
export function validateSafeUrl(value,field='URL'){let url;try{url=new URL(String(value));}catch{bad(`${field} must be a valid URL`);}if(!['https:','http:'].includes(url.protocol))bad(`${field} must use HTTP or HTTPS`);if(url.username||url.password)bad(`${field} cannot contain credentials`);if(url.hostname.length>253)bad(`${field} has an invalid hostname`);return true;}
