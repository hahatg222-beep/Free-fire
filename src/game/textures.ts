import * as THREE from 'three';

export interface ProceduralTextureSet {
  grassMap: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  woodCrateMap: THREE.CanvasTexture;
  roofTileMap: THREE.CanvasTexture;
  stuccoBump: THREE.CanvasTexture;
  clockFaceMap: THREE.CanvasTexture;
  containerRibMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  stonePlazaMap: THREE.CanvasTexture;
  stonePlazaBump: THREE.CanvasTexture;
  dirtRoadMap: THREE.CanvasTexture;
  oceanWaveMap: THREE.CanvasTexture;
  windowGlassMap: THREE.CanvasTexture;
  woodDoorMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const all: THREE.Texture[] = [];

  const finalizeColor = (c: HTMLCanvasElement, repeatX = 1, repeatY = 1) => {
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = Math.min(8, maxAnisotropy);
    all.push(tex);
    return tex;
  };

  const finalizeData = (c: HTMLCanvasElement, repeatX = 1, repeatY = 1) => {
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = Math.min(4, maxAnisotropy);
    all.push(tex);
    return tex;
  };

  // 1. High-detail Tropical Grass albedo (rich sunlit Bermuda meadow mottling + wild clover tufts)
  const [gc, gctx] = makeCanvas(512, 512);
  gctx.fillStyle = '#3b6d28';
  gctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 3 + Math.random() * 20;
    const shade = Math.random();
    gctx.fillStyle =
      shade < 0.32
        ? 'rgba(38, 80, 28, 0.35)'
        : shade < 0.68
          ? 'rgba(78, 126, 44, 0.28)'
          : shade < 0.90
            ? 'rgba(116, 146, 52, 0.22)'
            : 'rgba(148, 134, 72, 0.14)'; // subtle dry sunlit grass patch
    gctx.beginPath();
    gctx.arc(x, y, r, 0, Math.PI * 2);
    gctx.fill();
  }
  // Fine grass blades (dark shadow + sunlit golden tips)
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const len = 5 + Math.random() * 9;
    const sway = (Math.random() - 0.5) * 5;
    gctx.strokeStyle = i % 3 === 0 ? 'rgba(142, 178, 72, 0.34)' : 'rgba(24, 54, 16, 0.42)';
    gctx.lineWidth = i % 3 === 0 ? 1.0 : 1.3;
    gctx.beginPath();
    gctx.moveTo(x, y);
    gctx.lineTo(x + sway, y - len);
    gctx.stroke();
  }
  const grassMap = finalizeColor(gc, 18, 18);

  // 2. Grass bump
  const [gb, gbctx] = makeCanvas(256, 256);
  gbctx.fillStyle = '#808080';
  gbctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const v = 70 + Math.floor(Math.random() * 115);
    gbctx.fillStyle = `rgb(${v},${v},${v})`;
    gbctx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 2 + Math.random() * 4);
  }
  const grassBump = finalizeData(gb, 18, 18);

  // 3. Wood Crate planks + realistic wood grain + cross brace + corner nails
  const [wc, wctx] = makeCanvas(256, 256);
  wctx.fillStyle = '#9c6838';
  wctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6; i++) {
    const y = i * (256 / 6);
    wctx.fillStyle = i % 2 === 0 ? '#8c5a2f' : '#a46e3c';
    wctx.fillRect(0, y, 256, 256 / 6 - 3);
    // Fine horizontal wood grain streaks
    for (let s = 0; s < 14; s++) {
      wctx.strokeStyle = s % 2 === 0 ? 'rgba(60, 34, 14, 0.22)' : 'rgba(198, 144, 86, 0.16)';
      wctx.lineWidth = 1.2;
      wctx.beginPath();
      const gy = y + 3 + Math.random() * (256 / 6 - 8);
      wctx.moveTo(0, gy);
      wctx.lineTo(256, gy + (Math.random() - 0.5) * 3);
      wctx.stroke();
    }
    wctx.fillStyle = '#422813';
    wctx.fillRect(0, y + 256 / 6 - 3, 256, 3);
  }
  wctx.strokeStyle = '#6c4322';
  wctx.lineWidth = 22;
  wctx.beginPath();
  wctx.moveTo(20, 20);
  wctx.lineTo(236, 236);
  wctx.stroke();
  wctx.strokeStyle = '#5a361a';
  wctx.lineWidth = 24;
  wctx.strokeRect(12, 12, 232, 232);
  wctx.fillStyle = '#241c16';
  const nailPts = [
    [22, 22], [234, 22], [22, 234], [234, 234], [128, 22], [128, 234],
  ];
  for (const [nx, ny] of nailPts) {
    wctx.beginPath();
    wctx.arc(nx, ny, 4, 0, Math.PI * 2);
    wctx.fill();
  }
  const woodCrateMap = finalizeColor(wc, 1, 1);

  // 4. Roof terracotta / tile bump pattern
  const [rc, rctx] = makeCanvas(256, 256);
  rctx.fillStyle = '#c8c8c8';
  rctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const off = (row % 2) * 16;
    for (let col = -1; col < 9; col++) {
      const x = col * 32 + off;
      const g = rctx.createLinearGradient(x, y, x, y + 32);
      g.addColorStop(0, '#f2f2f2');
      g.addColorStop(0.55, '#c8c8c8');
      g.addColorStop(1, '#707070');
      rctx.fillStyle = g;
      rctx.fillRect(x + 1, y + 1, 30, 30);
    }
  }
  const roofTileMap = finalizeColor(rc, 2, 2);

  // 5. Stucco wall bump (fine weathered plaster grain)
  const [sc, sctx] = makeCanvas(256, 256);
  sctx.fillStyle = '#808080';
  sctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const v = 90 + Math.floor(Math.random() * 75);
    sctx.fillStyle = `rgb(${v},${v},${v})`;
    sctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const stuccoBump = finalizeData(sc, 2, 2);

  // 6. Clock Tower dial face (high-contrast slate bezel & crisp dark hands)
  const [cc, cctx] = makeCanvas(256, 256);
  cctx.fillStyle = '#1e293b';
  cctx.fillRect(0, 0, 256, 256);
  cctx.fillStyle = '#f5ecd4';
  cctx.beginPath();
  cctx.arc(128, 128, 114, 0, Math.PI * 2);
  cctx.fill();
  cctx.strokeStyle = '#92400e';
  cctx.lineWidth = 8;
  cctx.beginPath();
  cctx.arc(128, 128, 106, 0, Math.PI * 2);
  cctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const x1 = 128 + Math.cos(a) * 76;
    const y1 = 128 + Math.sin(a) * 76;
    const x2 = 128 + Math.cos(a) * 96;
    const y2 = 128 + Math.sin(a) * 96;
    cctx.strokeStyle = '#0f172a';
    cctx.lineWidth = i % 3 === 0 ? 11 : 6;
    cctx.beginPath();
    cctx.moveTo(x1, y1);
    cctx.lineTo(x2, y2);
    cctx.stroke();
  }
  cctx.strokeStyle = '#0f172a';
  cctx.lineWidth = 12;
  cctx.lineCap = 'round';
  cctx.beginPath();
  cctx.moveTo(128, 128);
  cctx.lineTo(84, 88);
  cctx.stroke();
  cctx.lineWidth = 8;
  cctx.beginPath();
  cctx.moveTo(128, 128);
  cctx.lineTo(176, 76);
  cctx.stroke();
  cctx.fillStyle = '#b45309';
  cctx.beginPath();
  cctx.arc(128, 128, 11, 0, Math.PI * 2);
  cctx.fill();
  const clockFaceMap = finalizeColor(cc, 1, 1);

  // 7. Corrugated Shipping Container bump
  const [cr, crctx] = makeCanvas(128, 128);
  for (let x = 0; x < 128; x += 8) {
    crctx.fillStyle = '#c4c4c4';
    crctx.fillRect(x, 0, 4, 128);
    crctx.fillStyle = '#484848';
    crctx.fillRect(x + 4, 0, 4, 128);
  }
  const containerRibMap = finalizeData(cr, 3, 1);

  // 8. Soft radial contact shadow disc
  const [sh, shctx] = makeCanvas(128, 128);
  const grad = shctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(10, 18, 12, 0.58)');
  grad.addColorStop(0.55, 'rgba(10, 18, 12, 0.28)');
  grad.addColorStop(1, 'rgba(10, 18, 12, 0)');
  shctx.fillStyle = grad;
  shctx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(sh);
  all.push(contactShadowMap);

  // 9. Stone Plaza interlocking flagstone paving (albedo + bump)
  const [sp, spctx] = makeCanvas(512, 512);
  const [spb, spbctx] = makeCanvas(256, 256);
  spctx.fillStyle = '#736a5c'; // mortar seams
  spctx.fillRect(0, 0, 512, 512);
  spbctx.fillStyle = '#383838';
  spbctx.fillRect(0, 0, 256, 256);
  const stonePalette = ['#ada28f', '#a19582', '#b7ac99', '#998d7a', '#a89c88'];
  for (let row = 0; row < 8; row++) {
    const off = (row % 2) * 32;
    for (let col = -1; col < 9; col++) {
      const sx = col * 64 + off + 3;
      const sy = row * 64 + 3;
      const colHex = stonePalette[(row * 5 + col + 10) % stonePalette.length];
      spctx.fillStyle = colHex;
      spctx.fillRect(sx, sy, 58, 58);
      // subtle mineral speckle
      for (let k = 0; k < 10; k++) {
        spctx.fillStyle = k % 2 === 0 ? 'rgba(255,250,240,0.12)' : 'rgba(60,52,44,0.12)';
        spctx.fillRect(sx + Math.random() * 52, sy + Math.random() * 52, 4, 4);
      }
      const bv = 175 + ((row * 7 + col * 11) % 45);
      spbctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      spbctx.fillRect(sx / 2, sy / 2, 29, 29);
    }
  }
  const stonePlazaMap = finalizeColor(sp, 3, 3);
  const stonePlazaBump = finalizeData(spb, 3, 3);

  // 10. Packed Tropical Dirt Road with gravel pebbles & subtle tire ruts
  const [dr, drctx] = makeCanvas(256, 256);
  drctx.fillStyle = '#99774d';
  drctx.fillRect(0, 0, 256, 256);
  // Subtle dusty center and worn wheel tracks
  drctx.fillStyle = 'rgba(122, 92, 56, 0.45)';
  drctx.fillRect(42, 0, 38, 256);
  drctx.fillRect(176, 0, 38, 256);
  drctx.fillStyle = 'rgba(182, 148, 102, 0.30)';
  drctx.fillRect(102, 0, 52, 256);
  for (let i = 0; i < 950; i++) {
    const px = Math.random() * 256;
    const py = Math.random() * 256;
    const pr = 1 + Math.random() * 2.5;
    drctx.fillStyle =
      i % 3 === 0 ? 'rgba(218, 192, 152, 0.42)' : i % 3 === 1 ? 'rgba(92, 68, 42, 0.42)' : 'rgba(136, 104, 68, 0.32)';
    drctx.beginPath();
    drctx.arc(px, py, pr, 0, Math.PI * 2);
    drctx.fill();
  }
  const dirtRoadMap = finalizeColor(dr, 1, 6);

  // 11. Scrolling Tropical Ocean Wave ripple height/caustic map
  const [ow, owctx] = makeCanvas(256, 256);
  owctx.fillStyle = '#606060';
  owctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const w1 = Math.sin((x / 256) * Math.PI * 6 + Math.cos((y / 256) * Math.PI * 4) * 1.4);
      const w2 = Math.cos((y / 256) * Math.PI * 8 - (x / 256) * Math.PI * 2);
      const val = Math.floor(128 + (w1 * 0.55 + w2 * 0.45) * 85);
      owctx.fillStyle = `rgb(${val},${val},${val})`;
      owctx.fillRect(x, y, 2, 2);
    }
  }
  const oceanWaveMap = finalizeData(ow, 18, 18);

  // 12. Sky-reflecting Architectural Window Glass with mullions
  const [wg, wgctx] = makeCanvas(128, 128);
  const wGrad = wgctx.createLinearGradient(0, 0, 0, 128);
  wGrad.addColorStop(0, '#5ea8d6');
  wGrad.addColorStop(0.48, '#234a66');
  wGrad.addColorStop(0.55, '#19354a');
  wGrad.addColorStop(1, '#315770');
  wgctx.fillStyle = wGrad;
  wgctx.fillRect(0, 0, 128, 128);
  // Diagonal sun sheen across panes
  wgctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  wgctx.beginPath();
  wgctx.moveTo(14, 0);
  wgctx.lineTo(48, 0);
  wgctx.lineTo(0, 74);
  wgctx.lineTo(0, 38);
  wgctx.closePath();
  wgctx.fill();
  // Dark wood/metal frame & cross mullions
  wgctx.strokeStyle = '#1e293b';
  wgctx.lineWidth = 10;
  wgctx.strokeRect(5, 5, 118, 118);
  wgctx.lineWidth = 6;
  wgctx.beginPath();
  wgctx.moveTo(64, 0);
  wgctx.lineTo(64, 128);
  wgctx.moveTo(0, 64);
  wgctx.lineTo(128, 64);
  wgctx.stroke();
  const windowGlassMap = finalizeColor(wg, 1, 1);

  // 13. Paneled Timber Door with brass knob
  const [wd, wdctx] = makeCanvas(128, 256);
  wdctx.fillStyle = '#5c381f';
  wdctx.fillRect(0, 0, 128, 256);
  wdctx.strokeStyle = '#3d2412';
  wdctx.lineWidth = 6;
  wdctx.strokeRect(14, 16, 100, 96);
  wdctx.strokeRect(14, 134, 100, 102);
  wdctx.fillStyle = '#6f4526';
  wdctx.fillRect(20, 22, 88, 84);
  wdctx.fillRect(20, 140, 88, 90);
  // Brass doorknob
  wdctx.fillStyle = '#facc15';
  wdctx.beginPath();
  wdctx.arc(102, 128, 7, 0, Math.PI * 2);
  wdctx.fill();
  wdctx.strokeStyle = '#92400e';
  wdctx.lineWidth = 2;
  wdctx.stroke();
  const woodDoorMap = finalizeColor(wd, 1, 1);

  return {
    grassMap,
    grassBump,
    woodCrateMap,
    roofTileMap,
    stuccoBump,
    clockFaceMap,
    containerRibMap,
    contactShadowMap,
    stonePlazaMap,
    stonePlazaBump,
    dirtRoadMap,
    oceanWaveMap,
    windowGlassMap,
    woodDoorMap,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
