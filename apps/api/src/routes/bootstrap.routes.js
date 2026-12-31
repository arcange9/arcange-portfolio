import { Router } from 'express';
import { requireAdmin } from '../middleware/admin.middleware.js';
import { audit } from '../utils/audit.js';
import Profile from '../models/Profile.js';
import Project from '../models/Project.js';
import Skill from '../models/Skill.js';
import Education from '../models/Education.js';
import Experience from '../models/Experience.js';
import SocialLink from '../models/SocialLink.js';
import SiteSettings from '../models/SiteSettings.js';

const router = Router();
router.use(requireAdmin);

const fallbackSkills = [
  {name:'Python',category:'Programming Languages',icon:'python'},
  {name:'C',category:'Programming Languages',icon:'c'},
  {name:'C++',category:'Programming Languages',icon:'cplusplus'},
  {name:'Java',category:'Programming Languages',icon:'java'},
  {name:'JavaScript',category:'Programming Languages',icon:'javascript'},
  {name:'SQL',category:'Programming Languages',icon:'mysql'},
  {name:'HTML5',category:'Web Development',icon:'html5'},
  {name:'CSS3',category:'Web Development',icon:'css3'},
  {name:'React.js',category:'Web Development',icon:'react'},
  {name:'Node.js',category:'Web Development',icon:'nodedotjs'},
  {name:'Express.js',category:'Web Development',icon:'express'},
  {name:'AI Integration',category:'AI & Machine Learning',icon:'openai'},
  {name:'Prompt Engineering',category:'AI & Machine Learning',icon:'openai'},
  {name:'Retrieval-Augmented Generation (RAG)',category:'AI & Machine Learning',icon:'openai'},
  {name:'MongoDB',category:'Databases',icon:'mongodb'},
  {name:'MySQL',category:'Databases',icon:'mysql'},
  {name:'NoSQL',category:'Databases',icon:''},
  {name:'Arduino',category:'Embedded Systems & IoT',icon:'arduino'},
  {name:'Embedded Systems',category:'Embedded Systems & IoT',icon:'arduino'},
  {name:'Embedded Firmware',category:'Embedded Systems & IoT',icon:'arduino'},
  {name:'LED & LCD Interfacing',category:'Embedded Systems & IoT',icon:'arduino'},
  {name:'Sensor Integration',category:'Embedded Systems & IoT',icon:'arduino'},
  {name:'Digital Electronics',category:'Digital Electronics',icon:'arduino'},
  {name:'Computer Hardware',category:'Computer Hardware',icon:''},
  {name:'PC Assembly & Configuration',category:'Computer Hardware',icon:''},
  {name:'Computer Refurbishment',category:'Computer Hardware',icon:''},
  {name:'SOLIDWORKS (theory)',category:'Design & CAD',icon:'solidworks'},
  {name:'3D Enclosure Design',category:'Design & CAD',icon:'solidworks'},
  {name:'Electron.js',category:'Desktop Applications',icon:'electron'},
  {name:'Git',category:'Developer Tools',icon:'git'},
  {name:'GitHub',category:'Developer Tools',icon:'github'},
  {name:'Windows',category:'Operating Systems',icon:'windows'},
  {name:'Linux',category:'Operating Systems',icon:'linux'},
  {name:'IT Support & Troubleshooting',category:'IT Support & Troubleshooting',icon:''}
];
const fallbackProjects = [
  { title:'Munyarwanda AI', slug:'munyarwanda-ai', category:'AI / RAG', description:'A Kinyarwanda-focused AI project exploring retrieval-augmented generation and AI integration.', published:true, featured:true, status:'completed', technologies:['AI','RAG'] },
  { title:'Arcange AI Assistant', slug:'arcange-ai-assistant', category:'AI / Desktop', description:'A personal AI assistant concept combining desktop software with AI APIs.', published:true, status:'completed', technologies:['AI','Electron.js'] },
  { title:'NextBit Updates', slug:'nextbit-updates', category:'Technology Media', description:'A technology and ICT news brand focused on digital developments.', published:true, status:'completed', technologies:['Technology','Media'] },
  { title:'NextByte Academy', slug:'nextbyte-academy', category:'Education', description:'A technology learning platform concept for practical programming education.', published:true, status:'completed', technologies:['Education','Web'] }
];
const fallbackSocials = [
  { platform:'GitHub', label:'GitHub', url:'https://github.com/arcange9', icon:'github', enabled:true, sortOrder:1 },
  { platform:'Instagram', label:'Instagram', url:'https://instagram.com/arcangegram', icon:'instagram', enabled:true, sortOrder:2 },
  { platform:'Telegram', label:'Telegram', url:'https://t.me/izerearcange', icon:'send', enabled:true, sortOrder:3 },
  { platform:'Facebook', label:'Facebook', url:'https://facebook.com/arcange.froky', icon:'facebook', enabled:true, sortOrder:4 }
];

router.post('/current-site', async (req, res, next) => {
  try {
    const created = { profiles:0, projects:0, skills:0, education:0, experience:0, socials:0, settings:0 };
    const updated = { legacySkillCategories:0, defaultTheme:0 };

    if (!(await Profile.exists({}))) {
      await Profile.create({
        name:'Mukamyi Izere Arcange',
        title:'Software Developer • AI Builder • Computer Systems & Architecture',
        shortBio:'Building practical digital experiences with software, AI, web technologies and computer systems.',
        longBio:'I am focused on programming, web development, AI, databases and computer systems. This portfolio brings together the projects, technical interests, learning journey and experiments I build as I grow as a developer.'
      });
      created.profiles = 1;
    }

    for (const [index, skill] of fallbackSkills.entries()) {
      const existing = await Skill.findOne({ name:skill.name });
      if (!existing) {
        await Skill.create({
          ...skill,
          level:0,
          published:true,
          sortOrder:index+1
        });
        created.skills += 1;
      } else if (/^(technology|other)$/i.test(String(existing.category || '').trim())) {
        existing.category = skill.category;
        if (!existing.icon && skill.icon) existing.icon = skill.icon;
        await existing.save();
        updated.legacySkillCategories += 1;
      }
    }

    const fallbackEducation = [
      { institution:'Apaper International School', program:'Primary 1–2', level:'Primary Education', startYear:2016, endYear:2017, description:'Primary 1 and Primary 2.', featured:false, published:true },
      { institution:'Indatwa Nursery & Primary', program:'Primary 3–6', level:'Primary Education', startYear:2018, endYear:2022, description:'Completed Primary 3 through Primary 6.', featured:false, published:true },
      { institution:'École Secondaire Kaduha', program:'Secondary 1–3', level:'General Secondary Education', startYear:2022, endYear:2025, description:'Completed Secondary 1 through Secondary 3.', featured:false, published:true },
      { institution:'Karenge Adventist Secondary School', program:'Computer Systems & Architecture — Level 3', level:'Level 3 (L3)', startYear:2025, endYear:2026, description:'Studied Computer Systems & Architecture at Level 3.', featured:true, published:true }
    ];
    for (const education of fallbackEducation) {
      const exists = await Education.findOne({ institution:education.institution, program:education.program });
      if (!exists) {
        await Education.create(education);
        created.education += 1;
      }
    }

    for (const project of fallbackProjects) {
      const existing = await Project.findOne({ slug:project.slug });
      if (!existing) {
        await Project.create(project);
        created.projects += 1;
      }
    }

    if (!(await Experience.exists({ organization:'Ejo Labs — Technology Training Program' }))) {
      await Experience.create({
        organization:'Ejo Labs — Technology Training Program',
        role:'Technology Training',
        type:'Training',
        description:'Participated in a technology training program, developing practical knowledge around AI integration, Retrieval-Augmented Generation (RAG), software development and collaborative project work.',
        published:true
      });
      created.experience = 1;
    }

    for (const social of fallbackSocials) {
      const existing = await SocialLink.findOne({ platform:social.platform });
      if (!existing) {
        await SocialLink.create(social);
        created.socials += 1;
      }
    }

    let siteSettings = await SiteSettings.findOne();
    if (!siteSettings) {
      siteSettings = await SiteSettings.create({
        siteName:'Mukamyi Izere Arcange',
        copyrightText:'All rights reserved.',
        copyrightStartYear:new Date().getFullYear(),
        autoUpdateCopyrightYear:true,
        colors:{
          primary:'#10B981', secondary:'#F59E0B', accent:'#10B981',
          background:'#09090B', surface:'#18181B', text:'#F4F4F5', muted:'#A1A1AA'
        }
      });
      created.settings = 1;
    } else {
      const colors = siteSettings.colors || {};
      const isOldDefault = colors.primary?.toLowerCase()==='#8b5cf6' &&
        colors.secondary?.toLowerCase()==='#ff4ecd' &&
        colors.accent?.toLowerCase()==='#42e8ff' &&
        colors.background?.toLowerCase()==='#070711';
      if (isOldDefault) {
        siteSettings.colors = {
          primary:'#10B981', secondary:'#F59E0B', accent:'#10B981',
          background:'#09090B', surface:'#18181B', text:'#F4F4F5', muted:'#A1A1AA'
        };
        await siteSettings.save();
        updated.defaultTheme = 1;
      }
    }

    await audit(req,'CREATE','bootstrap','Current website defaults synced into CMS',undefined,{created,updated});
    res.json({ ok:true, message:'Current website defaults are now available in the CMS.', created, updated });
  } catch (error) { next(error); }
});

export default router;
