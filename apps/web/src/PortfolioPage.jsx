import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, Award, Bot, Code2, ExternalLink, GraduationCap, Image as ImageIcon, Mail, MapPin, Search, Wrench } from 'lucide-react';

const TITLES = {
  about: ['About', 'A little more about my learning journey and technical interests.'],
  skills: ['Skills & expertise', 'A broader view of the tools, systems and technologies I am learning and using.'],
  projects: ['Projects', 'Selected experiments, practical builds and software projects.'],
  education: ['Education', 'Formal learning, training and the foundations behind my work.'],
  experience: ['Experience', 'Training, practical work and hands-on learning.'],
  achievements: ['Achievements', 'Milestones, recognition and completed activities.'],
  certificates: ['Certificates', 'Credentials and completed learning programmes.'],
  gallery: ['Photo gallery', 'A collection of moments from hardware, software, electronics and technology projects.'],
  contact: ['Contact', 'Ways to connect, ask a question or discuss a collaboration.']
};
const SOCIAL_ICONS = {github:'github',instagram:'instagram',telegram:'telegram',facebook:'facebook',linkedin:'linkedin',youtube:'youtube',x:'x',twitter:'x',whatsapp:'whatsapp',tiktok:'tiktok',discord:'discord',reddit:'reddit',medium:'medium',threads:'threads'};
const TECH_ICONS = {python:'python',c:'c','c++':'cplusplus',java:'java',javascript:'javascript',html5:'html5',css3:'css3','react.js':'react','node.js':'nodedotjs','express.js':'express',mongodb:'mongodb',mysql:'mysql',arduino:'arduino',electron:'electron','electron.js':'electron',git:'git',github:'github',windows:'windows',linux:'linux',solidworks:'solidworks',figma:'figma',tensorflow:'tensorflow',pytorch:'pytorch',openai:'openai'};
function validSlug(value) { return /^[a-z0-9-]+$/.test(value || '') ? value : ''; }
function SkillLogo({item}) {
  let slug = String(item.icon || TECH_ICONS[String(item.name || '').trim().toLowerCase()] || '').toLowerCase();
  if (slug.startsWith('simpleicons:') || slug.startsWith('simpleicons/')) slug = slug.slice(12);
  slug = validSlug(slug);
  return <span className="subpage-skill-logo" aria-hidden="true"><b>{String(item.name || '?').slice(0,1).toUpperCase()}</b>{slug && <img src={'https://cdn.simpleicons.org/' + slug} alt="" loading="lazy" onError={e => e.currentTarget.remove()}/>}</span>;
}
function SocialIcon({name}) {
  const slug = SOCIAL_ICONS[String(name || '').trim().toLowerCase()];
  return <span className="subpage-social-icon" aria-hidden="true">{slug ? <img src={'https://cdn.simpleicons.org/' + slug} alt="" loading="lazy" onError={e => e.currentTarget.remove()}/> : <ExternalLink size={16}/>}</span>;
}
function EmptyState({title,text}) { return <div className="subpage-empty"><h3>{title}</h3><p>{text}</p></div>; }

export default function PortfolioPage({
  page, enabled = true, profile = {}, skills = [], projects = [], education = [], experience = [],
  achievements = [], certificates = [], gallery = [], socials = [], resumeUrl = '', onSelectProject,
  onPreviewImage, contactForm
}) {
  const [skillFilter,setSkillFilter] = useState('All');
  const [projectQuery,setProjectQuery] = useState('');
  const [projectCategory,setProjectCategory] = useState('All');
  const heading = TITLES[page] || ['Page not found','The requested page could not be found.'];
  const skillCategories = useMemo(() => ['All',...new Set(skills.map(skill => skill.category || 'Other'))],[skills]);
  const filteredSkills = useMemo(() => skills.filter(skill => skillFilter === 'All' || (skill.category || 'Other') === skillFilter),[skills,skillFilter]);
  const projectCategories = useMemo(() => ['All',...new Set(projects.map(project => project.category).filter(Boolean))],[projects]);
  const filteredProjects = useMemo(() => projects.filter(project =>
    (projectCategory === 'All' || project.category === projectCategory) &&
    (String(project.title || '') + ' ' + String(project.description || '') + ' ' + (project.technologies || []).join(' ')).toLowerCase().includes(projectQuery.toLowerCase())
  ),[projects,projectCategory,projectQuery]);

  if (!TITLES[page]) return <main id="main" className="subpage"><div className="subpage-wrap"><EmptyState title={heading[0]} text={heading[1]}/><a className="subpage-back" href="/"><ArrowLeft size={15}/> Back to home</a></div></main>;
  if (!enabled) return <main id="main" className="subpage"><div className="subpage-wrap"><EmptyState title={heading[0]+' is currently hidden'} text="This section has been disabled from the portfolio settings."/><a className="subpage-back" href="/"><ArrowLeft size={15}/> Back to home</a></div></main>;

  return <main id="main" className="subpage">
    <div className="subpage-wrap">
      <div className="subpage-crumb"><a href="/">Home</a><span>/</span><span>{heading[0]}</span></div>
      <header className="subpage-heading"><p className="eyebrow">ARCANGE PORTFOLIO / {page.toUpperCase()}</p><h1>{heading[0]}</h1><p>{heading[1]}</p></header>

      {page === 'about' && <section className="subpage-about">
        <div className="subpage-about-copy"><h2>{profile.title || 'Software, AI and Computer Systems'}</h2><p>{profile.longBio || profile.shortBio || 'I am focused on programming, web development, AI, databases and computer systems. This portfolio brings together my projects, technical interests and learning journey.'}</p>{profile.shortBio && profile.longBio && <p>{profile.shortBio}</p>}
          <div className="subpage-facts">{profile.location && <span><MapPin size={15}/>{profile.location}</span>}{profile.email && <a href={'mailto:' + profile.email}><Mail size={15}/>{profile.email}</a>}{resumeUrl && <a href={resumeUrl+(resumeUrl.includes('?')?'&':'?')+'download='+encodeURIComponent('Mukamyi-Izere-Arcange-CV')} download={/\\.docx(?:\\?|$)/i.test(resumeUrl)?'Mukamyi-Izere-Arcange-CV.docx':'Mukamyi-Izere-Arcange-CV.pdf'}>Download CV <ArrowUpRight size={15}/></a>}</div>
        </div>
        <div className="subpage-founder-note"><strong>Founder & CEO — Umusingi Labs</strong><span>An early-stage technology venture focused on building in AI, machine learning and software engineering.</span></div><div className="subpage-feature-grid"><article><Code2/><h3>Software</h3><p>Programming, web and desktop application development.</p></article><article><Bot/><h3>AI & data</h3><p>AI integration, RAG concepts and database technologies.</p></article><article><Wrench/><h3>Computer hardware</h3><p>PC assembly, refurbishment, hardware troubleshooting and system architecture.</p></article><article><ImageIcon/><h3>Electronics & embedded</h3><p>Digital electronics, Arduino, sensors, firmware and enclosure design.</p></article></div>
      </section>}

      {page === 'skills' && <section className="subpage-section">
        <div className="subpage-filters" aria-label="Filter skills">{skillCategories.map(category => <button type="button" key={category} className={skillFilter === category ? 'active' : ''} onClick={() => setSkillFilter(category)}>{category === 'All' ? 'All skills' : category}<small>{category === 'All' ? skills.length : skills.filter(item => (item.category || 'Other') === category).length}</small></button>)}</div>
        {filteredSkills.length ? <div className="subpage-skill-grid">{filteredSkills.map((item,index) => <motion.article className="subpage-skill-card" key={item._id || item.name} initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{duration:.22,delay:Math.min(index*.015,.18)}}><div className="subpage-skill-head"><SkillLogo item={item}/><span>{String(index+1).padStart(2,'0')}</span></div><h3>{item.name}</h3><p>{item.category || 'Other'}</p>{item.level > 0 && <div className="subpage-level"><span style={{width:Math.min(100,Math.max(0,Number(item.level)))+'%'}}/></div>}</motion.article>)}</div> : <EmptyState title="No skills in this category" text="Add skills or change the category filter in the Skills section."/>}
      </section>}

      {page === 'projects' && <section className="subpage-section">
        <div className="subpage-toolbar"><label><Search size={16}/><input value={projectQuery} onChange={e=>setProjectQuery(e.target.value)} placeholder="Search projects or technologies…" aria-label="Search projects"/></label><select value={projectCategory} onChange={e=>setProjectCategory(e.target.value)} aria-label="Filter project category">{projectCategories.map(category=><option key={category}>{category}</option>)}</select></div>
        {filteredProjects.length ? <div className="subpage-project-grid">{filteredProjects.map((item,index)=><motion.article className="subpage-project-card" key={item._id || item.slug || item.title} initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{duration:.24,delay:Math.min(index*.02,.2)}}>{item.imageUrl && <img className="subpage-project-image" src={item.imageUrl} alt={item.title || 'Project image'} loading="lazy"/>}<div className="subpage-card-kicker">{item.category || 'PROJECT'}{item.featured && <span>FEATURED</span>}</div><h3>{item.title || item.name}</h3><p>{item.description}</p>{item.technologies?.length>0 && <div className="subpage-tags">{item.technologies.map(tech=><span key={tech}>{tech}</span>)}</div>}<button type="button" onClick={()=>onSelectProject?.(item)}>View project details <ArrowUpRight size={15}/></button></motion.article>)}</div> : <EmptyState title="No matching projects" text="Try another search phrase or project category."/>}
      </section>}

      {page === 'gallery' && <section className="subpage-section">
        {gallery.length ? <div className="subpage-gallery-grid">{gallery.map((photo,index)=><button className="subpage-gallery-photo" type="button" key={photo._id||photo.url} onClick={()=>onPreviewImage?.({src:photo.url,alt:photo.alt||photo.name||'Portfolio gallery photo'})}><img src={photo.url} alt={photo.alt||photo.name||'Portfolio gallery photo'} loading="lazy"/><span>{photo.name||'Portfolio photo'}</span><small>{String(index+1).padStart(2,'0')}</small></button>)}</div> : <EmptyState title="Gallery is being prepared" text="Published photos uploaded through Admin → Gallery will appear here."/>}
      </section>}

      {page === 'education' && <section className="subpage-section">{education.length ? <div className="subpage-entry-grid">{education.map(item=><article className="subpage-entry-card" key={item._id || item.institution+item.program}><GraduationCap/><p className="subpage-entry-meta">{item.institution}{item.level ? ' · '+item.level : ''}</p><h3>{item.program}</h3><p>{item.startYear || ''}{item.endYear ? ' — '+item.endYear : ''}</p>{item.description && <p>{item.description}</p>}</article>)}</div> : <EmptyState title="Education will appear here" text="Published education entries from the admin panel will be displayed on this page."/>}</section>}

      {page === 'experience' && <section className="subpage-section">{experience.length ? <div className="subpage-experience-list">{experience.map((item,index)=><article className="subpage-experience-card" key={item._id || item.organization+item.role}><span className="subpage-index">{String(index+1).padStart(2,'0')}</span><div><h3>{item.role || item.type || 'Experience'}</h3><p className="subpage-entry-meta">{item.organization}</p><p>{item.description}</p>{(item.startDate || item.endDate) && <small>{item.startDate ? new Date(item.startDate).getFullYear() : '—'} – {item.endDate ? new Date(item.endDate).getFullYear() : 'Present'}</small>}{item.technologies?.length>0&&<div className="subpage-tags">{item.technologies.map(tech=><span key={tech}>{tech}</span>)}</div>}</div></article>)}</div> : <EmptyState title="Experience will appear here" text="Published training and experience entries from the admin panel will be displayed here."/>}</section>}

      {page === 'achievements' && <section className="subpage-section">{achievements.length ? <div className="subpage-entry-grid">{achievements.map(item=><article className="subpage-entry-card" key={item._id || item.title}>{item.imageUrl&&<button className="subpage-image-button" type="button" onClick={()=>onPreviewImage?.({src:item.imageUrl,alt:item.title})}><img src={item.imageUrl} alt={item.title} loading="lazy"/></button>}<Award/><p className="subpage-entry-meta">{item.organization}{item.year ? ' · '+item.year : ''}</p><h3>{item.title}</h3><p>{item.description}</p>{item.link&&<a href={item.link} target="_blank" rel="noreferrer">View achievement <ArrowUpRight size={14}/></a>}</article>)}</div> : <EmptyState title="Achievements will appear here" text="Published achievements from the admin panel will be displayed on this page."/>}</section>}

      {page === 'certificates' && <section className="subpage-section">{certificates.length ? <div className="subpage-entry-grid">{certificates.map(item=><article className="subpage-entry-card" key={item._id || item.title}>{item.imageUrl&&<button className="subpage-image-button" type="button" onClick={()=>onPreviewImage?.({src:item.imageUrl,alt:item.title})}><img src={item.imageUrl} alt={item.title} loading="lazy"/></button>}<Award/><p className="subpage-entry-meta">{item.issuer}</p><h3>{item.title}</h3><p>{item.issueDate ? new Date(item.issueDate).getFullYear() : ''}{item.credentialId ? ' · '+item.credentialId : ''}</p>{item.credentialUrl&&<a href={item.credentialUrl} target="_blank" rel="noreferrer">Verify credential <ArrowUpRight size={14}/></a>}</article>)}</div> : <EmptyState title="Certificates will appear here" text="Published certificates from the admin panel will be displayed on this page."/>}</section>}

      {page === 'contact' && <section className="subpage-section"><div className="subpage-contact-grid"><article className="subpage-contact-card"><h2>Let's connect.</h2><p>Reach out through one of these channels or send a message using the form.</p>{profile.email && <a href={'mailto:' + profile.email}><Mail size={17}/>{profile.email}</a>}{profile.phone && <a href={'tel:' + profile.phone}>{profile.phone}</a>}{socials.map(([name,url])=><a href={url} key={name} target="_blank" rel="noreferrer"><SocialIcon name={name}/>{name}<ArrowUpRight size={14}/></a>)}</article><div className="subpage-contact-form">{contactForm}</div></div></section>}

      <div className="subpage-bottom"><a className="subpage-back" href="/"><ArrowLeft size={15}/> Back to home</a></div>
    </div>
  </main>;
}
