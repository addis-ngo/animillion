import React, { useEffect, useRef } from 'react';
import { gameGlobals } from '../lib/gameGlobals';

interface CharacterPortraitProps {
  runnerId: number;
  size?: number;
}

/**
 * Renders a crisp pixelated square head-profile portrait cropped directly
 * from the live game runner sprite (automatically updating once sprite sheets load).
 */
export function CharacterPortrait({ runnerId, size = 96 }: CharacterPortraitProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (runnerId === 1 || runnerId === 2) {
      let active = true;
      const img = new Image();
      img.onload = () => {
        if (!active) return;
        const target = canvasRef.current;
        if (!target) return;
        const tctx = target.getContext('2d');
        if (!tctx) return;
        tctx.clearRect(0, 0, size, size);
        tctx.imageSmoothingEnabled = false;
        if (runnerId === 1) {
          // Crop cleanly around Ichigo's spiky orange hair, face, collar, and Zangetsu blade.
          tctx.drawImage(img, 18, 0, 31, 31, 0, 0, size, size);
        } else {
          // Crop cleanly around Deku's full green hair, white highlight, face, collar, and fist.
          tctx.drawImage(img, 2, 0, 36, 36, 0, 0, size, size);
        }
      };
      img.src = runnerId === 1 ? '/assets/ichigo-idle.png' : '/assets/deku-idle.png';
      return () => {
        active = false;
      };
    }
    const g = gameGlobals();
    const off = document.createElement('canvas');
    off.width = 360;
    off.height = 174;
    const octx = off.getContext('2d', { willReadFrequently: true });
    if (!octx) return;

    let lastSig = '';
    let ticks = 0;

    const renderHead = () => {
      const target = canvasRef.current;
      if (!target) return;
      const tctx = target.getContext('2d');
      if (!tctx) return;

      octx.clearRect(0, 0, off.width, off.height);
      g.drawPlayer(off, runnerId, 0, false, null);

      // Scan strictly above the ground shadow ellipse (y = 143)
      const scanW = 120;
      const scanH = 140;
      const img = octx.getImageData(0, 0, scanW, scanH).data;

      let topY = scanH;
      let botY = -1;
      for (let y = 0; y < scanH; y++) {
        for (let x = 0; x < scanW; x++) {
          if (img[(y * scanW + x) * 4 + 3] > 24) {
            if (y < topY) topY = y;
            if (y > botY) botY = y;
          }
        }
      }
      if (botY < topY) return;

      const totalH = botY - topY + 1;
      // Measure horizontal center strictly across the upper hair/head region
      // so wide weapons (e.g., Ichigo's sword) never pull the portrait off-center.
      const headScanEnd = Math.min(scanH, topY + Math.max(10, Math.round(totalH * (runnerId === 1 ? 0.24 : 0.34))));
      let minX = scanW;
      let maxX = -1;
      let filled = 0;
      for (let y = topY; y < headScanEnd; y++) {
        for (let x = 0; x < scanW; x++) {
          if (img[(y * scanW + x) * 4 + 3] > 24) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            filled++;
          }
        }
      }
      if (maxX < minX) return;

      const sig = `${topY}:${botY}:${minX}:${maxX}:${filled}`;
      if (sig === lastSig) return;
      lastSig = sig;

      const centerX = (minX + maxX + 1) / 2;
      const cropSide = Math.max(18, Math.round(totalH * (runnerId === 1 ? 0.42 : 0.46)));
      const sx = Math.max(0, Math.round(centerX - cropSide / 2));
      const sy = Math.max(0, Math.round(topY - 2));

      tctx.clearRect(0, 0, size, size);
      tctx.imageSmoothingEnabled = false;
      tctx.drawImage(off, sx, sy, cropSide, cropSide, 0, 0, size, size);
    };

    renderHead();
    const timer = window.setInterval(() => {
      ticks += 1;
      renderHead();
      if (ticks >= 24) window.clearInterval(timer);
    }, 150);

    return () => window.clearInterval(timer);
  }, [runnerId, size]);

  return (
    <canvas
      ref={canvasRef}
      className="stg-char-portrait"
      width={size}
      height={size}
      aria-hidden="true"
    />
  );
}
