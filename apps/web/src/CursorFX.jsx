import { useEffect, useRef, useState } from 'react';

const INTERACTIVE_SELECTOR = [
  'a[href]','button:not(:disabled)','[role="button"]','[data-cursor="interactive"]',
  'input:not([type="hidden"])','textarea','select','summary','[contenteditable="true"]'
].join(',');

export default function CursorFX() {
  const cursorRef = useRef(null);
  const frameRef = useRef(0);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const shouldEnable = () => setEnabled(finePointer.matches && !reducedMotion.matches);
    shouldEnable();
    finePointer.addEventListener?.('change', shouldEnable);
    reducedMotion.addEventListener?.('change', shouldEnable);
    return () => {
      finePointer.removeEventListener?.('change', shouldEnable);
      reducedMotion.removeEventListener?.('change', shouldEnable);
    };
  }, []);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!enabled || !cursor) return undefined;
    let visible = false;
    let pointerX = 0, pointerY = 0, targetX = 0, targetY = 0;
    let tiltX = 0, tiltY = 0;

    const paint = () => {
      frameRef.current = 0;
      pointerX += (targetX - pointerX) * 0.32;
      pointerY += (targetY - pointerY) * 0.32;
      cursor.style.setProperty('--cursor-x', pointerX + 'px');
      cursor.style.setProperty('--cursor-y', pointerY + 'px');
      cursor.style.setProperty('--cursor-tilt-x', tiltX + 'deg');
      cursor.style.setProperty('--cursor-tilt-y', tiltY + 'deg');
      if (Math.abs(targetX - pointerX) > 0.2 || Math.abs(targetY - pointerY) > 0.2) {
        frameRef.current = window.requestAnimationFrame(paint);
      }
    };
    const schedulePaint = () => {
      if (!frameRef.current) frameRef.current = window.requestAnimationFrame(paint);
    };
    const onPointerMove = (event) => {
      if (event.pointerType === 'touch') return;
      targetX = event.clientX;
      targetY = event.clientY;
      tiltX = Math.max(-13, Math.min(13, (event.movementY || 0) * -0.5));
      tiltY = Math.max(-13, Math.min(13, (event.movementX || 0) * 0.5));
      if (!visible) {
        visible = true;
        cursor.classList.add('is-visible');
      }
      const target = event.target instanceof Element ? event.target.closest(INTERACTIVE_SELECTOR) : null;
      const isTextField = Boolean(target && (
        target.matches('input,textarea,select,[contenteditable="true"]') ||
        target.closest('[contenteditable="true"]')
      ));
      cursor.classList.toggle('is-interactive', Boolean(target && !isTextField));
      cursor.classList.toggle('is-text-field', isTextField);
      cursor.dataset.label = isTextField ? '' : target ? 'OPEN' : 'MOVE';
      schedulePaint();
    };
    const hide = () => {
      visible = false;
      cursor.classList.remove('is-visible','is-interactive','is-pressed','is-text-field');
    };
    const onPointerDown = () => cursor.classList.add('is-pressed');
    const onPointerUp = () => cursor.classList.remove('is-pressed');
    const onWindowBlur = () => hide();

    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('pointercancel', hide, { passive: true });
    document.addEventListener('pointerleave', hide, { passive: true });
    window.addEventListener('blur', onWindowBlur);
    return () => {
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('pointercancel', hide);
      document.removeEventListener('pointerleave', hide);
      window.removeEventListener('blur', onWindowBlur);
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current);
    };
  }, [enabled]);

  if (!enabled) return null;
  return <div ref={cursorRef} className="cursor-fx" aria-hidden="true" data-label="MOVE">
    <span className="cursor-fx-aura" />
    <span className="cursor-fx-orbit cursor-fx-orbit-one" />
    <span className="cursor-fx-orbit cursor-fx-orbit-two" />
    <span className="cursor-fx-orbit cursor-fx-orbit-three" />
    <span className="cursor-fx-satellite cursor-fx-satellite-one" />
    <span className="cursor-fx-satellite cursor-fx-satellite-two" />
    <span className="cursor-fx-center" />
    <span className="cursor-fx-label" />
  </div>;
}
