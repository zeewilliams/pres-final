/* ============================================================
   figure.js — articulated stick figure puppet
   ------------------------------------------------------------
   The figure is a skeleton of joints with these named points
   (in figure-local coordinates; feet at y=0 baseline):

       head:      cy = -125
       neck:      cy = -110  (top of torso)
       shoulderL: cx = -2, cy = -100
       shoulderR: cx = +2, cy = -100
       elbowL:    derived from shoulder + upperArm length & angle
       elbowR:    same
       handL:     elbow + forearm length & angle
       handR:     same
       pelvis:    cy = -55
       hipL:      cx = -4, cy = -52
       hipR:      cx = +4, cy = -52
       kneeL:     derived from hip + thigh length & angle
       kneeR:     same
       footL:     knee + shin
       footR:     same

   STATE (figure.state):
       x, y               position in world (feet baseline)
       facing             1 = right, -1 = left
       scale              size multiplier
       bodyAngle          0 = upright, positive = leaning forward
       hipBend            0 = standing, positive = crouching (drops body)
       leftShoulder       angle from vertical (deg, + = backward swing)
       rightShoulder      same
       leftElbow          bend angle 0..150 (0 = straight)
       rightElbow         same
       leftHip            angle from vertical (deg)
       rightHip           same
       leftKnee           bend angle 0..150
       rightKnee          same

   Hand world position is derivable so we can have hands "grab"
   things or meet other hands at specific world coords.
   ============================================================ */

(function() {
'use strict';

const SVG_NS = 'http://www.w3.org/2000/svg';

// Figure constants (figure-local coords)
const FIG = {
  // body proportions
  headRadius: 13,
  headCy: -125,
  neckY: -110,
  shoulderY: -100,
  shoulderWidth: 4,
  pelvisY: -55,
  hipWidth: 8,

  upperArm: 22,
  forearm: 22,
  handRadius: 4,

  thigh: 28,
  shin: 28,
  footRadius: 4.5,

  torsoWidth: 7,
  limbWidth: 6.5,

  packX: -16, packY: -90, packW: 14, packH: 32,
  capWidth: 36, capHeight: 8, // for graduation cap, attached to head
};

function el(tag, attrs) {
  const e = document.createElementNS(SVG_NS, tag);
  if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
}

class Figure {
  constructor(opts = {}) {
    this.id = opts.id || ('fig-' + Math.random().toString(36).slice(2));
    this.scale = opts.scale || 1;
    this.fill = opts.fill || '#0A0810';
    this.hasBackpack = opts.backpack !== false;

    // State — all the angles and positions that define the pose
    this.state = {
      x: opts.x || 0,
      y: opts.y || 0,
      facing: opts.facing || 1, // 1 = right, -1 = left
      scale: this.scale,

      // Body
      bodyLean: 0,        // forward lean of torso (deg). + = leaning forward
      hipDrop: 0,         // how much pelvis is lowered (px) — crouching
      bodyBob: 0,         // small vertical oscillation during walking

      // Arms (deg, 0 = arm hanging straight down)
      // + values rotate forward (toward facing direction)
      shoulderL: 0,
      shoulderR: 0,
      elbowL: 0,          // 0 = straight, 90 = right angle, 150 = fully bent
      elbowR: 0,

      // Legs (deg, 0 = leg hanging straight down)
      hipAngL: 0,
      hipAngR: 0,
      kneeL: 0,
      kneeR: 0,

      // Accessories
      hasCap: false,
      heartVisible: false,
      heartScale: 0,
      heldItem: null,     // {type, attachToHand: 'L'|'R', svgMarkup}
    };

    // Build the SVG group
    this.root = el('g', { id: this.id, 'class': 'figure' });
    this._buildSkeleton();
    this.applyState();
  }

  _buildSkeleton() {
    // Outer transform applies position, scale, facing
    // All sub-elements use figure-local coords (feet at y=0)

    // Body wrap: handles bob and overall body offsets
    this.bodyWrap = el('g', { 'class': 'body-wrap' });
    this.root.appendChild(this.bodyWrap);

    // === BACKPACK (drawn first, behind body) ===
    if (this.hasBackpack) {
      this.backpack = el('rect', {
        x: FIG.packX, y: FIG.packY,
        width: FIG.packW, height: FIG.packH,
        rx: 2, fill: this.fill, 'class': 'fig-pack'
      });
      this.bodyWrap.appendChild(this.backpack);
    }

    // === LEGS (drawn behind torso) ===
    // Each leg is two segments: thigh (hip→knee) and shin (knee→foot)
    // We use polylines we'll update each frame.
    this.legL = el('g', { 'class': 'leg-l' });
    this.legLThigh = el('line', {
      stroke: this.fill, 'stroke-width': FIG.limbWidth, 'stroke-linecap': 'round'
    });
    this.legLShin = el('line', {
      stroke: this.fill, 'stroke-width': FIG.limbWidth, 'stroke-linecap': 'round'
    });
    this.legLFoot = el('circle', { r: FIG.footRadius, fill: this.fill });
    this.legL.appendChild(this.legLThigh);
    this.legL.appendChild(this.legLShin);
    this.legL.appendChild(this.legLFoot);
    this.bodyWrap.appendChild(this.legL);

    this.legR = el('g', { 'class': 'leg-r' });
    this.legRThigh = el('line', {
      stroke: this.fill, 'stroke-width': FIG.limbWidth, 'stroke-linecap': 'round'
    });
    this.legRShin = el('line', {
      stroke: this.fill, 'stroke-width': FIG.limbWidth, 'stroke-linecap': 'round'
    });
    this.legRFoot = el('circle', { r: FIG.footRadius, fill: this.fill });
    this.legR.appendChild(this.legRThigh);
    this.legR.appendChild(this.legRShin);
    this.legR.appendChild(this.legRFoot);
    this.bodyWrap.appendChild(this.legR);

    // === TORSO ===
    this.torso = el('line', {
      stroke: this.fill, 'stroke-width': FIG.torsoWidth, 'stroke-linecap': 'round'
    });
    this.bodyWrap.appendChild(this.torso);

    // === HEAD ===
    this.head = el('circle', {
      r: FIG.headRadius, fill: this.fill
    });
    this.bodyWrap.appendChild(this.head);

    // === GRADUATION CAP (initially hidden) ===
    this.cap = el('g', { 'class': 'fig-cap', opacity: 0 });
    this.cap.appendChild(el('rect', {
      x: -FIG.capWidth/2, y: -3, width: FIG.capWidth, height: FIG.capHeight, fill: this.fill
    }));
    // Trapezoid top
    this.cap.appendChild(el('polygon', {
      points: `${-FIG.capWidth/2 - 3},-3 0,-13 ${FIG.capWidth/2 + 3},-3`,
      fill: this.fill
    }));
    // Tassel
    this.cap.appendChild(el('line', {
      x1: FIG.capWidth/2 - 5, y1: -8,
      x2: FIG.capWidth/2 + 6, y2: 6,
      stroke: '#FFB347', 'stroke-width': 1.5
    }));
    this.cap.appendChild(el('circle', {
      cx: FIG.capWidth/2 + 7, cy: 8, r: 3, fill: '#FFB347'
    }));
    this.bodyWrap.appendChild(this.cap);

    // === ARMS (drawn in front of torso) ===
    this.armL = el('g', { 'class': 'arm-l' });
    this.armLUpper = el('line', {
      stroke: this.fill, 'stroke-width': FIG.limbWidth, 'stroke-linecap': 'round'
    });
    this.armLFore = el('line', {
      stroke: this.fill, 'stroke-width': FIG.limbWidth - 0.5, 'stroke-linecap': 'round'
    });
    this.handL = el('circle', { r: FIG.handRadius, fill: this.fill });
    this.armL.appendChild(this.armLUpper);
    this.armL.appendChild(this.armLFore);
    this.armL.appendChild(this.handL);
    this.bodyWrap.appendChild(this.armL);

    this.armR = el('g', { 'class': 'arm-r' });
    this.armRUpper = el('line', {
      stroke: this.fill, 'stroke-width': FIG.limbWidth, 'stroke-linecap': 'round'
    });
    this.armRFore = el('line', {
      stroke: this.fill, 'stroke-width': FIG.limbWidth - 0.5, 'stroke-linecap': 'round'
    });
    this.handR = el('circle', { r: FIG.handRadius, fill: this.fill });
    this.armR.appendChild(this.armRUpper);
    this.armR.appendChild(this.armRFore);
    this.armR.appendChild(this.handR);
    this.bodyWrap.appendChild(this.armR);

    // === HELD ITEM (in hand) - hidden by default ===
    this.heldItemL = el('g', { 'class': 'held-l', opacity: 0 });
    this.heldItemR = el('g', { 'class': 'held-r', opacity: 0 });
    this.bodyWrap.appendChild(this.heldItemL);
    this.bodyWrap.appendChild(this.heldItemR);

    // === HEART (inner state - Scene 8/9-style) ===
    this.heart = el('g', { 'class': 'fig-heart', opacity: 0 });
    const heartPath = el('path', {
      d: 'M 0 8 C -8 0 -16 -4 -16 -12 C -16 -20 -8 -22 0 -12 C 8 -22 16 -20 16 -12 C 16 -4 8 0 0 8 Z',
      fill: '#FF4D6D'
    });
    this.heart.appendChild(heartPath);
    this.bodyWrap.appendChild(this.heart);
  }

  // ============ JOINT POSITION CALCULATIONS ============
  // Returns figure-local positions of every joint. These can be
  // converted to world coords via worldOf().

  getJoints() {
    const s = this.state;
    const lean = s.bodyLean * Math.PI / 180;
    const sinL = Math.sin(lean), cosL = Math.cos(lean);

    // Pelvis (hip center) — drops when hipDrop > 0 (crouching)
    const pelvisY = FIG.pelvisY + s.hipDrop;

    // Hips are at pelvis level with small horizontal offset
    const hipL = { x: -FIG.hipWidth/2, y: pelvisY };
    const hipR = { x:  FIG.hipWidth/2, y: pelvisY };

    // === LEGS ===
    // Hip angle = rotation of thigh from vertical. + = swing forward
    function leg(hip, hipAngle, kneeBend) {
      const thighRad = hipAngle * Math.PI / 180;
      const knee = {
        x: hip.x + FIG.thigh * Math.sin(thighRad),
        y: hip.y + FIG.thigh * Math.cos(thighRad)
      };
      // Shin angle = thigh angle - kneeBend (knee bends backward, away from forward direction)
      // For natural knee bend, the shin swings forward when knee bends from a forward-swung thigh
      const shinRad = (hipAngle - kneeBend) * Math.PI / 180;
      const foot = {
        x: knee.x + FIG.shin * Math.sin(shinRad),
        y: knee.y + FIG.shin * Math.cos(shinRad)
      };
      return { knee, foot };
    }
    const lL = leg(hipL, s.hipAngL, s.kneeL);
    const lR = leg(hipR, s.hipAngR, s.kneeR);

    // === TORSO + HEAD ===
    // Torso pivots at pelvis. Forward lean rotates everything above pelvis.
    // Shoulder neutral position is pelvis + (0, -45). With lean it rotates.
    const torsoLength = (FIG.shoulderY - FIG.pelvisY); // negative number, e.g. -45
    // Apply lean rotation around pelvis
    const neckBase = {
      x: 0 + (-torsoLength) * sinL,
      y: pelvisY + torsoLength * cosL
    };
    // shoulders horizontal offset, also rotated by lean
    const sL_local = { x: -FIG.shoulderWidth, y: torsoLength };
    const sR_local = { x:  FIG.shoulderWidth, y: torsoLength };
    function rotateLocal(p, sin, cos, anchor) {
      return {
        x: anchor.x + (p.x * cos - p.y * sin),
        y: anchor.y + (p.x * sin + p.y * cos)
      };
    }
    // Rotate around pelvis (0, pelvisY)
    const shoulderL = rotateLocal({ x: -FIG.shoulderWidth, y: torsoLength },
      sinL, cosL, { x: 0, y: pelvisY });
    const shoulderR = rotateLocal({ x:  FIG.shoulderWidth, y: torsoLength },
      sinL, cosL, { x: 0, y: pelvisY });

    // Head sits 15 above neck base, also rotated by lean
    const headOffset = -15;
    const headCenter = rotateLocal({ x: 0, y: torsoLength + headOffset },
      sinL, cosL, { x: 0, y: pelvisY });

    // === ARMS ===
    // shoulderAngle = angle of upper arm from straight-down vertical
    // body lean affects the arm's neutral orientation too (arm hangs straight in world space)
    // But we'll compute relative to body lean.
    function arm(shoulder, shoulderAngle, elbowBend) {
      // Total upper-arm angle in world = shoulderAngle + bodyLean
      const upperRad = (shoulderAngle + s.bodyLean) * Math.PI / 180;
      const elbow = {
        x: shoulder.x + FIG.upperArm * Math.sin(upperRad),
        y: shoulder.y + FIG.upperArm * Math.cos(upperRad)
      };
      // Forearm bends at elbow. elbowBend is positive = forearm rotates FORWARD
      // (in the +facing direction) past the upper arm. So the elbow points "back"
      // (the inside of the joint faces forward — natural human elbow in side view).
      const foreRad = (shoulderAngle + s.bodyLean + elbowBend) * Math.PI / 180;
      const hand = {
        x: elbow.x + FIG.forearm * Math.sin(foreRad),
        y: elbow.y + FIG.forearm * Math.cos(foreRad)
      };
      return { elbow, hand };
    }
    const aL = arm(shoulderL, s.shoulderL, s.elbowL);
    const aR = arm(shoulderR, s.shoulderR, s.elbowR);

    return {
      pelvis: { x: 0, y: pelvisY },
      hipL, hipR,
      kneeL: lL.knee, kneeR: lR.knee,
      footL: lL.foot, footR: lR.foot,
      neck: { x: shoulderL.x/2 + shoulderR.x/2, y: shoulderL.y/2 + shoulderR.y/2 },
      shoulderL, shoulderR,
      elbowL: aL.elbow, elbowR: aR.elbow,
      handL: aL.hand, handR: aR.hand,
      head: headCenter,
    };
  }

  // ============ APPLY STATE TO SVG ============
  applyState() {
    const s = this.state;
    const j = this.getJoints();

    // Root transform: position + scale + facing
    const flip = s.facing === -1 ? -1 : 1;
    this.root.setAttribute('transform',
      `translate(${s.x}, ${s.y}) scale(${flip * s.scale}, ${s.scale})`);

    // Body bob (vertical oscillation during walking)
    this.bodyWrap.setAttribute('transform', `translate(0, ${s.bodyBob})`);

    // Legs
    this.legLThigh.setAttribute('x1', j.hipL.x);
    this.legLThigh.setAttribute('y1', j.hipL.y);
    this.legLThigh.setAttribute('x2', j.kneeL.x);
    this.legLThigh.setAttribute('y2', j.kneeL.y);
    this.legLShin.setAttribute('x1', j.kneeL.x);
    this.legLShin.setAttribute('y1', j.kneeL.y);
    this.legLShin.setAttribute('x2', j.footL.x);
    this.legLShin.setAttribute('y2', j.footL.y);
    this.legLFoot.setAttribute('cx', j.footL.x);
    this.legLFoot.setAttribute('cy', j.footL.y);

    this.legRThigh.setAttribute('x1', j.hipR.x);
    this.legRThigh.setAttribute('y1', j.hipR.y);
    this.legRThigh.setAttribute('x2', j.kneeR.x);
    this.legRThigh.setAttribute('y2', j.kneeR.y);
    this.legRShin.setAttribute('x1', j.kneeR.x);
    this.legRShin.setAttribute('y1', j.kneeR.y);
    this.legRShin.setAttribute('x2', j.footR.x);
    this.legRShin.setAttribute('y2', j.footR.y);
    this.legRFoot.setAttribute('cx', j.footR.x);
    this.legRFoot.setAttribute('cy', j.footR.y);

    // Torso: pelvis to neck
    this.torso.setAttribute('x1', j.pelvis.x);
    this.torso.setAttribute('y1', j.pelvis.y);
    // Neck is midpoint of shoulders
    const neckX = (j.shoulderL.x + j.shoulderR.x) / 2;
    const neckY = (j.shoulderL.y + j.shoulderR.y) / 2;
    this.torso.setAttribute('x2', neckX);
    this.torso.setAttribute('y2', neckY);

    // Head
    this.head.setAttribute('cx', j.head.x);
    this.head.setAttribute('cy', j.head.y);

    // Cap follows head (sits on top, accounting for body lean)
    if (this.cap) {
      const leanDeg = s.bodyLean;
      this.cap.setAttribute('transform',
        `translate(${j.head.x}, ${j.head.y - FIG.headRadius + 1}) rotate(${leanDeg})`);
      this.cap.setAttribute('opacity', s.hasCap ? 1 : 0);
    }

    // Arms
    this.armLUpper.setAttribute('x1', j.shoulderL.x);
    this.armLUpper.setAttribute('y1', j.shoulderL.y);
    this.armLUpper.setAttribute('x2', j.elbowL.x);
    this.armLUpper.setAttribute('y2', j.elbowL.y);
    this.armLFore.setAttribute('x1', j.elbowL.x);
    this.armLFore.setAttribute('y1', j.elbowL.y);
    this.armLFore.setAttribute('x2', j.handL.x);
    this.armLFore.setAttribute('y2', j.handL.y);
    this.handL.setAttribute('cx', j.handL.x);
    this.handL.setAttribute('cy', j.handL.y);

    this.armRUpper.setAttribute('x1', j.shoulderR.x);
    this.armRUpper.setAttribute('y1', j.shoulderR.y);
    this.armRUpper.setAttribute('x2', j.elbowR.x);
    this.armRUpper.setAttribute('y2', j.elbowR.y);
    this.armRFore.setAttribute('x1', j.elbowR.x);
    this.armRFore.setAttribute('y1', j.elbowR.y);
    this.armRFore.setAttribute('x2', j.handR.x);
    this.armRFore.setAttribute('y2', j.handR.y);
    this.handR.setAttribute('cx', j.handR.x);
    this.handR.setAttribute('cy', j.handR.y);

    // Held items follow their hand
    if (this.heldItemL) {
      this.heldItemL.setAttribute('transform', `translate(${j.handL.x}, ${j.handL.y})`);
    }
    if (this.heldItemR) {
      this.heldItemR.setAttribute('transform', `translate(${j.handR.x}, ${j.handR.y})`);
    }

    // Heart - in front of chest
    if (this.heart) {
      const chestX = (j.shoulderL.x + j.shoulderR.x + j.pelvis.x*2) / 4;
      const chestY = (j.shoulderL.y + j.shoulderR.y) / 2 + 15;
      this.heart.setAttribute('transform',
        `translate(${chestX}, ${chestY}) scale(${s.heartScale})`);
      this.heart.setAttribute('opacity', s.heartVisible ? 1 : 0);
    }

    // Pack
    if (this.backpack) {
      // Backpack moves with body lean — rotate it around pelvis
      const leanDeg = s.bodyLean;
      this.backpack.setAttribute('transform',
        `translate(0, ${s.hipDrop}) rotate(${leanDeg} 0 ${FIG.pelvisY})`);
    }
  }

  // ============ HELPERS ============
  setPos(x, y) {
    this.state.x = x;
    if (y !== undefined) this.state.y = y;
    this.applyState();
  }

  face(direction) {
    // 'left' or 'right' or 1 / -1
    this.state.facing = (direction === 'left' || direction === -1) ? -1 : 1;
    this.applyState();
  }

  // Convert a figure-local point to a world point
  worldOf(localPoint) {
    const s = this.state;
    return {
      x: s.x + localPoint.x * s.facing * s.scale,
      y: s.y + localPoint.y * s.scale
    };
  }

  // Convert a world point to figure-local
  localOf(worldPoint) {
    const s = this.state;
    return {
      x: (worldPoint.x - s.x) / s.scale * s.facing,
      y: (worldPoint.y - s.y) / s.scale
    };
  }

  // Hold an item in a hand. svgMarkup is appended to the hand group.
  holdItem(hand, svgMarkup) {
    const target = hand === 'L' ? this.heldItemL : this.heldItemR;
    target.innerHTML = svgMarkup;
    target.setAttribute('opacity', 1);
  }
  releaseItem(hand) {
    const target = hand === 'L' ? this.heldItemL : this.heldItemR;
    target.innerHTML = '';
    target.setAttribute('opacity', 0);
  }

  // Snapshot/restore state for animation interpolation
  snapshot() {
    return JSON.parse(JSON.stringify(this.state));
  }
}

window.LongWalk = window.LongWalk || {};
window.LongWalk.Figure = Figure;
window.LongWalk.FIG_CONST = FIG;

})();
