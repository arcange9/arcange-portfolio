import mongoose from 'mongoose';

const siteSettingsSchema = new mongoose.Schema({
  siteName: { type: String, default: 'Mukamyi Izere Arcange' },
  tagline: { type: String, default: '' },
  copyrightText: { type: String, default: 'All rights reserved.' },
  copyrightStartYear: { type: Number, default: new Date().getFullYear() },
  autoUpdateCopyrightYear: { type: Boolean, default: true },
  accent: { type: String, default: 'emerald-amber' },
  seoTitle: { type: String, default: '' },
  seoDescription: { type: String, default: '' },
  colors: {
    primary: { type: String, default: '#10B981' },
    secondary: { type: String, default: '#F59E0B' },
    accent: { type: String, default: '#10B981' },
    background: { type: String, default: '#09090B' },
    surface: { type: String, default: '#18181B' },
    text: { type: String, default: '#F4F4F5' },
    muted: { type: String, default: '#A1A1AA' }
  },
  siteControls: {
    sections: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    sectionOrder: { type: [String], default: ['about','skills','projects','gallery','education','experience','achievements','certificates','contact'] },
    previewCounts: { type: mongoose.Schema.Types.Mixed, default: () => ({ skills: 6, projects: 3, gallery: 3, education: 3, experience: 3, achievements: 3, certificates: 3 }) },
    effects: { type: mongoose.Schema.Types.Mixed, default: () => ({ threeD: true, scrollAnimations: true, pointerParallax: true, particleField: true, intensity: 0.7 }) },
    showHero: { type: Boolean, default: true },
    showFooter: { type: Boolean, default: true },
    showAllSocials: { type: Boolean, default: true },
    showTechTicker: { type: Boolean, default: true },
    showStats: { type: Boolean, default: true }
  }
}, { timestamps: true });

export default mongoose.model('SiteSettings', siteSettingsSchema);
