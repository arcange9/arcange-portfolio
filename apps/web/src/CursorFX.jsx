import { useEffect, useRef, useState } from 'react';

export default function CursorFX() {
  const cursorRef = useRef(null);
  const frameRef = useRef(0);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setEnabled(finePointer.matches && !reducedMotion.matches);
    update();
    finePointer.addEventListener?.('change', update);
    reducedMotion.addEventListener?.('change', update);
    return () => {
      finePointer.removeEventListener?.('change', update);
      reducedMotion.removeEventListener?.('change', update);
    };
  }, []);

  useEffect(() => {
    const node = cursorRef.current;
    if (!enabled || !node) return undefined;

    let targetX = -100, targetY = -100;
    let ringX = targetX, ringY = targetY;
    let dotX = targetX, dotY = targetY;

    const render = () => {
      frameRef.current = 0;
      dotX += (targetX - dotX) * 0.68;
      dotY += (targetY - dotY) * 0.68;
      ringX += (targetX - ringX) * 0.18;
      ringY += (targetY - ringY) * 0.18;
      node.style.setProperty('--dot-x', dotX + 'px');
      node.style.setProperty('--dot-y', dotY + 'px');
      node.style.setProperty('--ring-x', ringX + 'px');
      node.style.setProperty('--ring-y', ringY + 'px');
      if (
        Math.abs(targetX - dotX) > 0.15 ||
        Math.abs(targetY - dotY) > 0.15 ||
        Math.abs(targetX - ringX) > 0.25 ||
        Math.abs(targetY - ringY) > 0.25
      ) {
        frameRef.current = window.requestAnimationFrame(render);
      }
    };
    const schedule = () => {
      if (!frameRef.current) frameRef.current = window.requestAnimationFrame(render);
    };

    const onMove = event => {
      if (event.pointerType === 'touch') return;
      targetX = event.clientX;
      targetY = event.clientY;
      const target = event.target instanceof Element ? event.target : null;
      const interactive = target?.closest('a[href],button:not(:disabled),[role="button"],summary,[data-cursor="interactive"]');
      const textInput = target?.closest('input,textarea,select,[contenteditable="true"]');
      node.classList.toggle('is-interactive', Boolean(interactive && !textInput));
      node.classList.toggle('is-text', Boolean(textInput));
      node.classList.add('is-visible');
      schedule();
    };
    const hide = () => node.classList.remove('is-visible','is-interactive','is-text');
    const press = () => node.classList.add('is-pressed');
    const release = () => node.classList.remove('is-pressed');

    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerdown', press, { passive: true });
    document.addEventListener('pointerup', release, { passive: true });
    document.addEventListener('pointercancel', hide, { passive: true });
    document.addEventListener('pointerleave', hide, { passive: true });
    window.addEventListener('blur', hide);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerdown', press);
      document.removeEventListener('pointerup', release);
      document.removeEventListener('pointercancel', hide);
      document.removeEventListener('pointerleave', hide);
      window.removeEventListener('blur', hide);
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current);
    };
  }, [enabled]);

  if (!enabled) return null;
  return <div ref={cursorRef} className="cursor-fx" aria-hidden="true">
    <span className="cursor-fx-ring" />
    <span className="cursor-fx-dot" />
    <span className="cursor-fx-halo" />
  </div>;
}
