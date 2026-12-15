import { useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, Sparkles } from 'lucide-react';

export default function ProjectShowcase({ items = [], onSelect }) {
  const trackRef = useRef(null);
  const move = (direction) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: direction * Math.max(300, track.clientWidth * 0.78), behavior: 'smooth' });
  };

  if (!items.length) return null;

  return (
    <div className="project-showcase">
      <div className="showcase-heading">
        <div>
          <span className="mono-kicker">CURATED WORK / PROJECT SPOTLIGHT</span>
          <h3>Selected work, <span>in motion.</span></h3>
          <p>A closer look at projects, experiments and practical builds.</p>
        </div>
        <div className="showcase-controls" aria-label="Project carousel controls">
          <button type="button" onClick={() => move(-1)} aria-label="Previous projects"><ArrowLeft size={18}/></button>
          <button type="button" onClick={() => move(1)} aria-label="Next projects"><ArrowRight size={18}/></button>
        </div>
      </div>
      <div className="showcase-track" ref={trackRef} tabIndex={0} aria-label="Scrollable featured projects">
        {items.slice(0, 8).map((item, index) => (
          <motion.article
            className="showcase-card"
            key={item._id || item.title || item.name || index}
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: Math.min(index * 0.045, 0.2) }}
            whileHover={{ y: -7, rotateX: 1.5 }}
          >
            <div className="showcase-visual">
              {item.imageUrl ? (
                <img src={item.imageUrl} alt={item.title || item.name || 'Project preview'} loading="lazy"/>
              ) : (
                <div className={'showcase-art showcase-art-' + (index % 4)}>
                  <div className="showcase-art-grid"/>
                  <div className="showcase-ring showcase-ring-one"/>
                  <div className="showcase-ring showcase-ring-two"/>
                  <div className="showcase-sphere"><Sparkles size={25}/></div>
                  <span className="showcase-art-category">{item.category || 'BUILD / EXPLORE'}</span>
                  <strong>{String(index + 1).padStart(2, '0')}</strong>
                </div>
              )}
              <span className="showcase-count">{String(index + 1).padStart(2, '0')} / {String(Math.min(items.length, 8)).padStart(2, '0')}</span>
            </div>
            <div className="showcase-card-body">
              <div className="showcase-card-title">
                <span>{item.category || 'PROJECT'}</span>
                <h4>{item.title || item.name || 'Untitled project'}</h4>
              </div>
              <p>{item.description || 'A practical build focused on learning, experimentation and useful technology.'}</p>
              {item.technologies?.length > 0 && (
                <div className="showcase-tech">
                  {item.technologies.slice(0, 3).map((tech) => <span key={tech}>{tech}</span>)}
                </div>
              )}
              <button type="button" className="showcase-open" onClick={() => onSelect?.(item)}>
                Explore project <ArrowUpRight size={16}/>
              </button>
            </div>
          </motion.article>
        ))}
      </div>
      <div className="showcase-scroll-note"><span/> Drag or use the arrows to explore</div>
    </div>
  );
}
