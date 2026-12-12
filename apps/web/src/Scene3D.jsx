import { motion } from 'framer-motion';

export default function Scene3D() {
  return (
    <div className="scene-3d" aria-hidden="true">
      <motion.div className="scene-orbit scene-orbit-one" animate={{ rotate: 360 }} transition={{ duration: 34, repeat: Infinity, ease: 'linear' }}>
        <span className="orbit-node node-one" />
        <span className="orbit-node node-two" />
      </motion.div>
      <motion.div className="scene-orbit scene-orbit-two" animate={{ rotate: -360 }} transition={{ duration: 46, repeat: Infinity, ease: 'linear' }}>
        <span className="orbit-node node-three" />
      </motion.div>
      <motion.div className="scene-cube-wrap" animate={{ y: [0, -13, 0], rotateZ: [0, 4, 0] }} transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}>
        <div className="scene-cube">
          <span className="cube-face cube-front">A<span>.</span></span>
          <span className="cube-face cube-back" />
          <span className="cube-face cube-right" />
          <span className="cube-face cube-left" />
          <span className="cube-face cube-top" />
          <span className="cube-face cube-bottom" />
        </div>
      </motion.div>
      <motion.div className="scene-chip chip-one" animate={{ y: [0, 9, 0], rotate: [0, 5, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>AI / ML</motion.div>
      <motion.div className="scene-chip chip-two" animate={{ y: [0, -8, 0] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}>BUILD · LEARN · CREATE</motion.div>
      <div className="scene-glow" />
    </div>
  );
}
