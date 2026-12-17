import { Box, Code2, Cpu, Database, HardDrive, Monitor, Wrench } from 'lucide-react';

const BRAND_SLUGS = {
  python:'python', c:'c', 'c language':'c', 'c++':'cplusplus', cpp:'cplusplus',
  java:'java', javascript:'javascript', js:'javascript', typescript:'typescript', ts:'typescript',
  'c#':'csharp', 'c sharp':'csharp', php:'php', ruby:'ruby', go:'go', golang:'go',
  rust:'rust', dart:'dart', r:'r', kotlin:'kotlin', swift:'swift', scala:'scala',
  perl:'perl', lua:'lua', bash:'gnubash', powershell:'powershell',
  html:'html5', html5:'html5', css:'css3', css3:'css3',
  'react.js':'react', react:'react', 'node.js':'nodedotjs', node:'nodedotjs',
  'express.js':'express', express:'express', 'vue.js':'vuedotjs', vue:'vuedotjs',
  angular:'angular', svelte:'svelte', vite:'vite',
  mongodb:'mongodb', mysql:'mysql', postgresql:'postgresql', postgres:'postgresql',
  sqlite:'sqlite', firebase:'firebase', redis:'redis',
  git:'git', github:'github', docker:'docker', kubernetes:'kubernetes',
  tensorflow:'tensorflow', pytorch:'pytorch', openai:'openai',
  'ai integration':'openai', 'prompt engineering':'openai',
  'retrieval-augmented generation (rag)':'openai', rag:'openai',
  figma:'figma', arduino:'arduino', 'raspberry pi':'raspberrypi', kicad:'kicad',
  windows:'windows', linux:'linux', ubuntu:'ubuntu', android:'android'
};

const FALLBACK_ICONS = {
  '3d enclosure design':Box,
  'solidworks':Box,
  'solidworks (theory)':Box,
  'computer hardware':Cpu,
  'pc assembly & configuration':Wrench,
  'pc assembly and configuration':Wrench,
  'computer refurbishment':HardDrive,
  'led & lcd interfacing':Monitor,
  'led and lcd interfacing':Monitor,
  'retrieval-augmented generation (rag)':Database,
  'rag':Database,
  'digital electronics':Cpu,
  'embedded systems':Cpu,
  'embedded firmware':Code2,
  'sensor integration':Cpu
};

function normalizeName(value) {
  return String(value || '').trim().toLowerCase().replace(/\\s+/g, ' ');
}

function safeSlug(value) {
  const slug = String(value || '').trim().toLowerCase()
    .replace(/^simpleicons[:/]/, '');
  if (!/^[a-z0-9-]+$/.test(slug)) return '';
  // SOLIDWORKS does not have a consistently available Simple Icons entry;
  // use the local CAD/3D fallback mark instead of a broken remote image.
  if (slug === 'solidworks') return '';
  return slug;
}

export default function SkillLogo({ name, icon, item, size = 38, className = 'skill-logo' }) {
  const skill = item || {};
  const label = name ?? skill.name ?? 'Skill';
  const iconValue = icon ?? skill.icon ?? '';
  const key = normalizeName(label);
  const slug = BRAND_SLUGS[key] || safeSlug(iconValue);
  const FallbackIcon = FALLBACK_ICONS[key] || Code2;

  return (
    <span
      className={className}
      style={{ width:size, height:size }}
      role="img"
      aria-label={String(label) + ' logo'}
      title={String(label)}
    >
      <FallbackIcon className="skill-logo-fallback" aria-hidden="true" />
      {slug && (
        <img
          src={'https://cdn.simpleicons.org/' + slug}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={event => {
            const fallback = event.currentTarget.previousElementSibling;
            if (fallback) fallback.setAttribute('hidden', 'true');
          }}
          onError={event => event.currentTarget.remove()}
        />
      )}
    </span>
  );
}
