/* ============================================================
   helpers.js — Scene construction helpers
   ------------------------------------------------------------
   Common SVG-creation utilities used by all scenes.
   ============================================================ */

(function() {
'use strict';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svg(tag, attrs) {
  const e = document.createElementNS(SVG_NS, tag);
  if (attrs) for (const k in attrs) {
    if (attrs[k] !== undefined && attrs[k] !== null) {
      e.setAttribute(k, attrs[k]);
    }
  }
  return e;
}

function group(transform) {
  const g = svg('g');
  if (transform) g.setAttribute('transform', transform);
  return g;
}

// === SCENERY ELEMENTS ===

function ground(y = 920, width = 1920, color = '#F4D4A1', opacity = 0.4) {
  return svg('line', { x1: 0, y1: y, x2: width, y2: y,
    stroke: color, 'stroke-opacity': opacity, 'stroke-width': 2 });
}

// Side-profile desk (looks like the reference image — like a school desk seen from the side).
// The desk is positioned so its FRONT edge is at the given `x` (where the figure faces).
// `figureSide` = 'left' means the figure sits to the LEFT of the desk and faces right (toward desk).
// `figureSide` = 'right' means the figure is on the RIGHT facing left.
function desk(opts) {
  const x = opts.x; // x of the FRONT of the desk (where the figure's body meets the desk)
  const groundY = opts.groundY || 920;
  const w = opts.width || 240;       // depth of desk surface (front-back)
  // Default topY calibrated so desk surface aligns with figure's hands when typing (scale 1.7)
  const topY = opts.topY || (groundY - 90);
  const color = opts.color || '#3D2E45';
  const accent = opts.accent || '#5A4055';
  const legColor = opts.legColor || '#15101E';
  const figureSide = opts.figureSide || 'left'; // figure sits to the left, desk extends right
  const g = group(`translate(${x}, 0)`);
  // desk surface extends from x in the direction OPPOSITE to figureSide
  const dir = figureSide === 'left' ? 1 : -1;
  // Desk top (thin slab)
  g.appendChild(svg('rect', {
    x: 0, y: topY,
    width: w * dir,
    height: 10, fill: accent
  }));
  // Underside shadow (gives depth)
  g.appendChild(svg('rect', {
    x: 0, y: topY + 10,
    width: w * dir,
    height: 3, fill: '#0A0810', opacity: 0.4
  }));
  // Front leg (close to figure)
  g.appendChild(svg('rect', {
    x: dir > 0 ? 4 : -10, y: topY + 13,
    width: 6, height: groundY - topY - 13,
    fill: legColor
  }));
  // Back leg (far from figure)
  g.appendChild(svg('rect', {
    x: dir > 0 ? w - 12 : -w + 6, y: topY + 13,
    width: 6, height: groundY - topY - 13,
    fill: legColor
  }));
  // Cross-beam between legs (perspective detail like in reference)
  g.appendChild(svg('rect', {
    x: dir > 0 ? 10 : -w + 12, y: groundY - 25,
    width: w - 22, height: 3,
    fill: legColor, opacity: 0.7
  }));
  return g;
}

// Side-profile chair with backrest (matches reference image)
// `seatX` = where the SEAT center is (figure's pelvis aligns here)
// Chair faces the desk: backrest is on the OPPOSITE side from the desk
// If figureSide='left' (figure on left of desk facing right), backrest is to figure's LEFT.
function chair(opts) {
  const x = opts.x;        // seat center x
  const groundY = opts.groundY || 920;
  // Default seatTop: aligns with figure's pelvis when sitting (hipDrop=25 at scale 1.7)
  // pelvis world y = groundY - 30 * scale = groundY - 51 (for scale 1.7)
  const seatTop = opts.seatTop || (groundY - 51);
  const seatW = opts.width || 80;
  const color = opts.color || '#2A1F30';
  const facing = opts.facing || 'right'; // direction figure faces while sitting
  const backDir = facing === 'right' ? -1 : 1; // backrest opposite to facing
  const g = group(`translate(${x}, 0)`);
  // Backrest vertical post
  g.appendChild(svg('rect', {
    x: backDir > 0 ? seatW/2 : -seatW/2 - 8,
    y: seatTop - 100,
    width: 8, height: 100, fill: color
  }));
  // Backrest top crossbar
  g.appendChild(svg('rect', {
    x: backDir > 0 ? seatW/2 - 4 : -seatW/2 - 12,
    y: seatTop - 100, width: 18, height: 6,
    fill: color
  }));
  // Backrest middle crossbar
  g.appendChild(svg('rect', {
    x: backDir > 0 ? seatW/2 : -seatW/2 - 8,
    y: seatTop - 50, width: 8, height: 14,
    fill: color, opacity: 0.6
  }));
  // Seat slab
  g.appendChild(svg('rect', {
    x: -seatW/2, y: seatTop,
    width: seatW, height: 10, fill: color
  }));
  // Seat underside shadow
  g.appendChild(svg('rect', {
    x: -seatW/2, y: seatTop + 10, width: seatW, height: 2,
    fill: '#0A0810', opacity: 0.4
  }));
  // Front chair leg (closest to viewer)
  g.appendChild(svg('rect', {
    x: -seatW/2 + 2, y: seatTop + 12,
    width: 5, height: groundY - seatTop - 12,
    fill: color
  }));
  // Back chair leg
  g.appendChild(svg('rect', {
    x: seatW/2 - 7, y: seatTop + 12,
    width: 5, height: groundY - seatTop - 12,
    fill: color
  }));
  return g;
}

// Helper: build a complete "figure sitting at desk" setup with proper alignment.
// Returns the chair and desk groups, positioned correctly relative to a figure at figureX.
// Add these to your worldLayer.
function deskSetup(opts) {
  const figureX = opts.figureX;
  const facing = opts.facing || 'right'; // figure faces toward the desk
  const groundY = opts.groundY || 920;
  // Place chair under the figure (seat aligns with figure pelvis area)
  const chairG = chair({
    x: figureX, groundY, facing,
    seatTop: opts.seatTop || (groundY - 51),
    color: opts.chairColor || '#2A1F30',
  });
  // Place desk in front of figure (in facing direction)
  const dir = facing === 'right' ? 1 : -1;
  const deskFrontX = figureX + dir * 55; // desk front edge ~55 units in front of figure
  const deskG = desk({
    x: deskFrontX, groundY,
    width: opts.deskWidth || 240,
    topY: opts.deskTopY || (groundY - 90),
    color: opts.deskColor || '#3D2E45',
    accent: opts.deskAccent || '#5A4055',
    figureSide: facing === 'right' ? 'left' : 'right',
  });
  return { chair: chairG, desk: deskG };
}

// Monitor in TRUE SIDE PROFILE.
// In side view, a monitor looks like:
//   - A thin tall rectangle (the display, viewed edge-on)
//   - A small base/stand at the bottom
// The display "faces" the user (in the direction of `facing`).
// `opts.facing` = direction the display points
function monitor(opts) {
  const x = opts.x;            // x of the monitor's vertical center line
  const topY = opts.topY;      // top of the monitor screen
  const h = opts.height || 100;
  const glow = opts.glow || '#5BA8E5';
  const facing = opts.facing || 'left'; // by default display faces left toward seated figure
  const dir = facing === 'right' ? 1 : -1;
  const g = group(`translate(${x}, ${topY})`);

  // Display body — thin slab (in side view, just a tall rectangle)
  const screenDepth = 4;
  g.appendChild(svg('rect', {
    x: -screenDepth/2, y: 0,
    width: screenDepth, height: h,
    fill: '#1F1B2E', stroke: '#3D2E45', 'stroke-width': 1.5,
  }));

  // Display glow (front face of screen — the side facing the user)
  // In side profile, this is a thin vertical strip on the dir-side edge of the slab
  g.appendChild(svg('rect', {
    x: dir > 0 ? screenDepth/2 - 1.5 : -screenDepth/2 - 0.5,
    y: 2, width: 2.5, height: h - 4,
    fill: glow, opacity: 0.85,
  }));

  // Bezel cap at top
  g.appendChild(svg('rect', {
    x: -screenDepth/2 - 1, y: -1,
    width: screenDepth + 2, height: 2,
    fill: '#3D2E45',
  }));

  // Stand (neck + base)
  // Neck
  g.appendChild(svg('rect', {
    x: -2, y: h, width: 4, height: 14, fill: '#1F1B2E',
  }));
  // Base (small horizontal foot)
  g.appendChild(svg('rect', {
    x: -10, y: h + 12, width: 20, height: 4, fill: '#1F1B2E',
  }));

  return g;
}

// A book stack (vertical pile) - more visual than just a single book
function bookStack(opts) {
  const x = opts.x;
  const groundY = opts.groundY || 920;
  const colors = opts.colors || ['#F4D4A1', '#E5B584', '#C9956F'];
  const g = group(`translate(${x}, 0)`);
  let y = groundY;
  for (const c of colors) {
    g.appendChild(svg('rect', { x: -22, y: y - 14, width: 44, height: 14,
      rx: 2, fill: c, stroke: '#0A0810', 'stroke-width': 1.5 }));
    g.appendChild(svg('line', { x1: 0, y1: y - 14, x2: 0, y2: y,
      stroke: '#0A0810', 'stroke-width': 1 }));
    y -= 15;
  }
  return g;
}

// A single book on a surface
function book(opts) {
  const x = opts.x;
  const y = opts.y || 920;
  const w = opts.width || 40;
  const h = opts.height || 22;
  const color = opts.color || '#F4D4A1';
  const g = group(`translate(${x}, ${y})`);
  g.appendChild(svg('rect', { x: -w/2, y: -h, width: w, height: h,
    rx: 2, fill: color, stroke: '#0A0810', 'stroke-width': 1.5 }));
  g.appendChild(svg('line', { x1: 0, y1: -h, x2: 0, y2: 0,
    stroke: '#0A0810', 'stroke-width': 1 }));
  return g;
}

// === SPEECH BUBBLES ===
// All speech is squiggle text "～～～" — abstract, no readable content.

function speechBubble(opts) {
  // opts: { x, y, width, height, tailX, tailY, lines: number }
  const x = opts.x, y = opts.y;
  const w = opts.width || 130;
  const h = opts.height || 60;
  const lines = opts.lines || 2;
  const tailDir = opts.tailDir || 'down-left'; // direction of speaker
  const g = group(`translate(${x}, ${y})`);
  // Bubble body (rounded rect)
  g.appendChild(svg('rect', { x: -w/2, y: -h/2, width: w, height: h,
    rx: 14, fill: '#FFFFFF', stroke: '#0A0810', 'stroke-width': 2 }));
  // Tail
  let tail;
  if (tailDir === 'down-left') {
    tail = svg('polygon', {
      points: `${-w/4},${h/2 - 2} ${-w/4 - 6},${h/2 + 18} ${-w/4 + 10},${h/2 - 2}`,
      fill: '#FFFFFF', stroke: '#0A0810', 'stroke-width': 2,
    });
  } else if (tailDir === 'down-right') {
    tail = svg('polygon', {
      points: `${w/4},${h/2 - 2} ${w/4 + 6},${h/2 + 18} ${w/4 - 10},${h/2 - 2}`,
      fill: '#FFFFFF', stroke: '#0A0810', 'stroke-width': 2,
    });
  } else if (tailDir === 'down') {
    tail = svg('polygon', {
      points: `${-6},${h/2 - 2} ${0},${h/2 + 18} ${6},${h/2 - 2}`,
      fill: '#FFFFFF', stroke: '#0A0810', 'stroke-width': 2,
    });
  }
  if (tail) g.appendChild(tail);
  // Cover the tail's border line that crosses the bubble
  g.appendChild(svg('rect', { x: -w/2 + 2, y: -h/2 + 2, width: w - 4, height: h - 4,
    rx: 12, fill: '#FFFFFF' }));
  // Squiggle lines
  for (let i = 0; i < lines; i++) {
    const ly = -h/2 + 18 + i * 20;
    g.appendChild(svg('path', {
      d: `M ${-w/2 + 14} ${ly} q 10 -8 20 0 t 20 0 t 20 0 t 20 0`,
      stroke: '#0A0810', 'stroke-width': 2.5, fill: 'none', 'stroke-linecap': 'round',
    }));
  }
  // Fade-in opacity start
  g.setAttribute('opacity', 0);
  return g;
}

// Fade-in animation for any SVG group
async function fadeIn(elem, duration = 400) {
  const { tween, EASE } = window.LongWalk;
  await tween({
    from: 0, to: 1, duration, easing: EASE.easeOut,
    onUpdate: (v) => elem.setAttribute('opacity', v),
  });
}

async function fadeOut(elem, duration = 400) {
  const { tween, EASE } = window.LongWalk;
  await tween({
    from: 1, to: 0, duration, easing: EASE.easeIn,
    onUpdate: (v) => elem.setAttribute('opacity', v),
  });
}

// === OUTCOME BANNERS ===

function outcomeBanner(text, opts = {}) {
  const x = opts.x || 960;
  const y = opts.y || 540;
  const color = opts.color || '#D4533F';
  const g = group(`translate(${x}, ${y})`);
  g.setAttribute('opacity', 0);
  // Banner background
  const t = svg('text', {
    'text-anchor': 'middle',
    'font-family': 'Inter, sans-serif',
    'font-size': 96,
    'font-weight': 700,
    'letter-spacing': 12,
    fill: color,
    stroke: '#0A0810',
    'stroke-width': 2,
  });
  t.textContent = text;
  g.appendChild(t);
  return g;
}

async function flashBanner(elem, opts = {}) {
  const { tween, wait, EASE } = window.LongWalk;
  // Fade in
  await tween({
    from: 0, to: 1, duration: 200, easing: EASE.easeOut,
    onUpdate: (v) => elem.setAttribute('opacity', v),
  });
  await wait(opts.hold || 1400);
  // Fade out
  await tween({
    from: 1, to: 0, duration: 400, easing: EASE.easeIn,
    onUpdate: (v) => elem.setAttribute('opacity', v),
  });
}

// === BACKGROUNDS ===

const GRADIENTS = {
  dawn: ['#1A1F35', '#2A2438', '#4A3050', '#15101E'],
  study: ['#1F1B2E', '#2A2438', '#3A2E48', '#15101E'],
  officeBlue: ['#0F1A2E', '#1F2540', '#2A3055', '#15101E'],
  officeWarm: ['#2A1F30', '#3A2E40', '#4A3848', '#1A1018'],
  officeCold: ['#0F1F2E', '#152838', '#1F3045', '#0A1018'],
  morning: ['#3A2E48', '#5A4060', '#7A5078', '#15101E'],
  hotel: ['#2A2030', '#3D2E45', '#5A3F50', '#15101E'],
  goldOpportunity: ['#2A1F20', '#4A3030', '#FFB347', '#15101E'],
  blueSilence: ['#0A0F1F', '#15182A', '#1F2238', '#080A15'],
  final: ['#1F1820', '#2A2030', '#3D2840', '#15101E'],
};

function makeGradient(id, colors) {
  const g = svg('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 });
  for (let i = 0; i < colors.length; i++) {
    g.appendChild(svg('stop', {
      offset: `${(i / (colors.length - 1)) * 100}%`,
      'stop-color': colors[i],
    }));
  }
  return g;
}

function background(gradientId) {
  return svg('rect', { x: 0, y: 0, width: 1920, height: 1080, fill: `url(#${gradientId})` });
}

// === STARS (for dawn/night backgrounds) ===

function stars(opts = {}) {
  const count = opts.count || 12;
  const g = group();
  for (let i = 0; i < count; i++) {
    const x = Math.random() * 1920;
    const y = Math.random() * 400;
    const r = Math.random() * 1.5 + 1;
    const dur = Math.random() * 3 + 2;
    const star = svg('circle', { cx: x, cy: y, r, fill: '#FFF', opacity: 0.7 });
    star.appendChild(svg('animate', {
      attributeName: 'opacity', values: '0.3;1;0.3', dur: dur + 's',
      repeatCount: 'indefinite', begin: (Math.random() * 2) + 's',
    }));
    g.appendChild(star);
  }
  return g;
}

// === WALL / WGU DOOR ===

function wguDoor(opts = {}) {
  const x = opts.x || 1700;
  const groundY = opts.groundY || 920;
  const g = group(`translate(${x}, ${groundY})`);
  // Glow halo
  const glowId = 'wguDoorGlow_' + Math.random().toString(36).slice(2, 8);
  // We'll inline this rather than use a gradient def
  g.appendChild(svg('ellipse', { cx: 0, cy: -90, rx: 130, ry: 160,
    fill: '#FFB347', opacity: 0.18 }));
  g.appendChild(svg('rect', { x: -70, y: -180, width: 140, height: 180, fill: '#FFB347', opacity: 0.3 }));
  g.appendChild(svg('rect', { x: -62, y: -172, width: 124, height: 172, fill: '#FFE8B4', opacity: 0.85 }));
  const t1 = svg('text', { x: 0, y: -100, 'text-anchor': 'middle',
    'font-family': 'Inter', 'font-size': 26, 'font-weight': 700,
    fill: '#1F1610', 'letter-spacing': 4 });
  t1.textContent = 'WGU';
  g.appendChild(t1);
  const t2 = svg('text', { x: 0, y: -75, 'text-anchor': 'middle',
    'font-family': 'Inter', 'font-size': 12, fill: '#1F1610', 'letter-spacing': 2 });
  t2.textContent = opts.subtitle || 'BS CYBERSECURITY';
  g.appendChild(t2);
  return g;
}

// === LAPTOP (laptop on figure's lap) ===

// Laptop drawn in TRUE SIDE PROFILE.
// In side view, a laptop looks like an "L" shape:
//   - A flat base (the keyboard) extending forward
//   - A screen tilted slightly back, hinged at the back-edge of the base
// `opts.facing` = direction the OPEN screen faces (where the user's eyes would be)
//                 'right' means screen tilts to face the right (user sits on right)
//                 'left'  means screen tilts to face the left (user sits on left)
function laptop(opts) {
  const x = opts.x, y = opts.y;          // bottom-front of laptop
  const baseDepth = opts.depth || opts.width || 36;    // front-to-back depth of base
  const baseThickness = 5;
  const screenH = opts.height || 32;
  const facing = opts.facing || 'right';
  const dir = facing === 'right' ? 1 : -1;
  // The "front" of the laptop is in the direction of `facing` (where the user is).
  // The "back" is opposite. The screen is hinged at the back.
  const g = group(`translate(${x}, ${y})`);

  // Base (keyboard) — flat horizontal slab
  // Front of base at x=0, back at x=-dir*baseDepth
  const baseFrontX = 0;
  const baseBackX = -dir * baseDepth;
  const minX = Math.min(baseFrontX, baseBackX);
  const baseW = Math.abs(baseDepth);
  g.appendChild(svg('rect', {
    x: minX, y: -baseThickness,
    width: baseW, height: baseThickness,
    fill: '#1A1620', stroke: '#3D2E45', 'stroke-width': 1.2,
  }));
  // Keyboard surface highlight
  g.appendChild(svg('rect', {
    x: minX + 1, y: -baseThickness,
    width: baseW - 2, height: 1,
    fill: '#4A3850',
  }));

  // Screen — tilted ~10° away from vertical, hinged at base-back
  // In side profile, this is a thin tall rectangle at the back of the base,
  // tilted slightly so the top leans away from the user (back-and-up)
  const tiltDeg = 10 * -dir;  // negative dir flips tilt direction
  const screenG = group(`translate(${baseBackX}, ${-baseThickness}) rotate(${tiltDeg})`);
  // Screen is a thin slab: x from 0 to 3 (depth), y from -screenH to 0
  screenG.appendChild(svg('rect', {
    x: 0, y: -screenH, width: 3.5, height: screenH,
    fill: '#1A1620', stroke: '#3D2E45', 'stroke-width': 1.2,
  }));
  // Display glow (the front of the screen, facing the user)
  // The "display side" of the screen is in the direction of `facing` (toward the user)
  // Since the screen is at baseBackX and the user is at baseFrontX (positive dir), the display is on the +dir side
  const displaySideX = dir > 0 ? 0 : 3.5;
  screenG.appendChild(svg('rect', {
    x: displaySideX - 0.5, y: -screenH + 2,
    width: 1.5, height: screenH - 4,
    fill: '#5BA8E5', opacity: 0.8,
  }));
  g.appendChild(screenG);

  return g;
}

// === RESUME TOWER (for Interview 2 - the impressive credentials moment) ===

function resumeTower(opts) {
  const x = opts.x;
  const groundY = opts.groundY || 920;
  const layerCount = opts.layers || 6;
  const layerHeight = 25;
  const g = group(`translate(${x}, ${groundY})`);
  g.setAttribute('opacity', 0); // hidden initially, animation reveals
  // Pile of paper layers — each slightly offset
  for (let i = 0; i < layerCount; i++) {
    const offsetX = (Math.random() - 0.5) * 4;
    const y = -(i + 1) * layerHeight;
    g.appendChild(svg('rect', {
      x: -40 + offsetX, y: y,
      width: 80, height: layerHeight,
      fill: '#F4E8C5', stroke: '#0A0810', 'stroke-width': 1,
    }));
    // Add some "text" lines
    g.appendChild(svg('line', { x1: -34 + offsetX, y1: y + 8, x2: 30 + offsetX, y2: y + 8,
      stroke: '#3A2E45', 'stroke-width': 1.5 }));
    g.appendChild(svg('line', { x1: -34 + offsetX, y1: y + 14, x2: 20 + offsetX, y2: y + 14,
      stroke: '#3A2E45', 'stroke-width': 1.5 }));
    g.appendChild(svg('line', { x1: -34 + offsetX, y1: y + 20, x2: 26 + offsetX, y2: y + 20,
      stroke: '#3A2E45', 'stroke-width': 1.5 }));
  }
  // Big text on the top: "ZEPHANIAH WILLIAMS"
  const headerY = -(layerCount * layerHeight) - 8;
  const t = svg('text', { x: 0, y: headerY,
    'text-anchor': 'middle', 'font-family': 'Inter', 'font-size': 11, 'font-weight': 700,
    fill: '#1F1610', 'letter-spacing': 1 });
  t.textContent = 'ZEPHANIAH WILLIAMS';
  g.appendChild(t);
  return g;
}

async function raiseTower(elem, duration = 1400) {
  const { tween, EASE } = window.LongWalk;
  elem.setAttribute('opacity', 1);
  // Animate scale from 0 vertical
  await tween({
    from: 0, to: 1, duration, easing: EASE.easeOut,
    onUpdate: (v) => {
      // We can fake scale-Y by adjusting the children's heights, but easier:
      // wrap the element and use transform
      // Since elem is a <g>, get its current transform string and append scaleY
      const baseTransform = elem.getAttribute('transform') || '';
      // strip any existing scale
      const cleanBase = baseTransform.replace(/scale\([^)]+\)/, '').trim();
      elem.setAttribute('transform', `${cleanBase} scale(1, ${v})`);
    }
  });
}

// === Checkmark (for "qualified" or "credentials approved" moment) ===

function checkmark(opts) {
  const x = opts.x, y = opts.y;
  const size = opts.size || 30;
  const color = opts.color || '#7FD178';
  const g = group(`translate(${x}, ${y})`);
  g.setAttribute('opacity', 0);
  // Circle background
  g.appendChild(svg('circle', { cx: 0, cy: 0, r: size,
    fill: color, stroke: '#0A0810', 'stroke-width': 2 }));
  // Check
  const s = size * 0.6;
  g.appendChild(svg('path', {
    d: `M ${-s/2} 0 L ${-s/6} ${s/2.5} L ${s/2} ${-s/2}`,
    stroke: '#FFF', 'stroke-width': 5,
    fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  }));
  return g;
}

// === Certs badge (small floating credential icons) ===

function certBadge(opts) {
  const x = opts.x, y = opts.y;
  const label = opts.label || 'Sec+';
  const color = opts.color || '#5BA8E5';
  const g = group(`translate(${x}, ${y})`);
  g.setAttribute('opacity', 0);
  // Hexagon
  const s = 28;
  const points = [];
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 - Math.PI / 6;
    points.push(`${Math.cos(a) * s},${Math.sin(a) * s}`);
  }
  g.appendChild(svg('polygon', { points: points.join(' '),
    fill: color, stroke: '#0A0810', 'stroke-width': 2 }));
  const t = svg('text', { x: 0, y: 5,
    'text-anchor': 'middle', 'font-family': 'Inter', 'font-size': 13,
    'font-weight': 700, fill: '#FFF', 'letter-spacing': 1 });
  t.textContent = label;
  g.appendChild(t);
  return g;
}

// === FLOATING CONCEPT WORDS (Scene 2 - knowledge accumulation) ===

function conceptWord(opts) {
  const x = opts.x, y = opts.y;
  const text = opts.text || 'encryption';
  const fontSize = opts.fontSize || 18;
  const color = opts.color || '#F4D4A1';
  const g = group(`translate(${x}, ${y})`);
  g.setAttribute('opacity', 0);
  const t = svg('text', { x: 0, y: 0,
    'text-anchor': 'middle', 'font-family': 'Fraunces, serif',
    'font-size': fontSize, 'font-style': 'italic',
    fill: color, 'letter-spacing': 1, opacity: 0.85 });
  t.textContent = text;
  g.appendChild(t);
  return g;
}

// === SUN / MOON for time passage ===

function sun(opts) {
  const x = opts.x || 1600;
  const y = opts.y || 200;
  const g = group(`translate(${x}, ${y})`);
  g.appendChild(svg('circle', { cx: 0, cy: 0, r: 45, fill: '#FFB347', opacity: 0.9 }));
  g.appendChild(svg('circle', { cx: 0, cy: 0, r: 60, fill: '#FFB347', opacity: 0.3 }));
  return g;
}

function moon(opts) {
  const x = opts.x || 1600;
  const y = opts.y || 180;
  const g = group(`translate(${x}, ${y})`);
  g.appendChild(svg('circle', { cx: 0, cy: 0, r: 40, fill: '#F4F0E8' }));
  // Crescent shadow
  g.appendChild(svg('circle', { cx: 13, cy: -5, r: 35, fill: '#1A1F35' }));
  return g;
}

// === EMAIL NOTIFICATION (for Wall of Silence) ===

function emailNotification(opts) {
  const x = opts.x, y = opts.y;
  const w = opts.width || 280;
  const h = opts.height || 70;
  const company = opts.company || 'TechCo';
  const showLogo = opts.disney || false;
  const g = group(`translate(${x}, ${y})`);
  g.setAttribute('opacity', 0);
  // Card background
  g.appendChild(svg('rect', { x: -w/2, y: -h/2, width: w, height: h, rx: 6,
    fill: '#FAFAF6', stroke: '#0A0810', 'stroke-width': 2 }));
  // Left red bar
  g.appendChild(svg('rect', { x: -w/2, y: -h/2, width: 5, height: h, fill: '#D4533F' }));
  // Title
  const t1 = svg('text', { x: -w/2 + 16, y: -h/2 + 22,
    'font-family': 'Inter', 'font-size': 14, 'font-weight': 600, fill: '#1F1610' });
  t1.textContent = showLogo ? 'Disney — Application Update' : (company + ' — Application Update');
  g.appendChild(t1);
  // Body
  const t2 = svg('text', { x: -w/2 + 16, y: -h/2 + 44,
    'font-family': 'Inter', 'font-size': 12, fill: '#5A4060' });
  t2.textContent = "We've decided not to move forward...";
  g.appendChild(t2);
  // Small timestamp
  const t3 = svg('text', { x: w/2 - 12, y: -h/2 + 22,
    'text-anchor': 'end', 'font-family': 'Inter', 'font-size': 10, fill: '#9A8A95' });
  t3.textContent = opts.time || 'now';
  g.appendChild(t3);
  return g;
}

window.LongWalk.help = {
  svg, group,
  ground, desk, chair, deskSetup, monitor, laptop,
  book, bookStack,
  speechBubble, outcomeBanner, flashBanner,
  fadeIn, fadeOut,
  makeGradient, background, GRADIENTS,
  stars, wguDoor,
  resumeTower, raiseTower,
  checkmark, certBadge, conceptWord,
  sun, moon,
  emailNotification,
};

})();
