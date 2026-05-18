/* ============================================================
   scenes.js — Scene definitions for The Long Walk
   ------------------------------------------------------------
   Each scene is an object:
     {
       id: 'scene1',
       chapter: 'CHAPTER 01 — October 2024',
       title: 'Where I Started',
       narrative: '...',
       resource: { label: '...', text: '...' },
       gradient: 'dawn',       // background gradient name from helpers.GRADIENTS
       setup(ctx)              // build world (returns nothing, populates ctx)
       play(ctx)               // async — runs the scene timeline
     }

   ctx = {
     stage,            // <svg> root
     worldLayer,       // <g> for scenery
     objectLayer,      // <g> for movable objects (books, items)
     figureLayer,      // <g> for character(s)
     overlayLayer,     // <g> for speech bubbles, banners
     fig,              // the main figure (already created)
     LongWalk,         // the namespace
     setNarrative(),   // update caption text
     showResource(),   // show resource panel
     hideResource(),
   }
   ============================================================ */

(function() {
'use strict';

const { actions, wait, parallel, sequence, help, tween, EASE } = window.LongWalk;
const { svg, group, ground, desk, chair, monitor, laptop, book, bookStack,
        speechBubble, outcomeBanner, flashBanner, fadeIn, fadeOut,
        background, makeGradient, stars, wguDoor,
        resumeTower, raiseTower, checkmark, certBadge, conceptWord,
        sun, moon, emailNotification } = help;

// =========================================================================
// SCENE 1 — Where I Started
// =========================================================================
const SCENE_1 = {
  id: 'scene1',
  chapter: 'CHAPTER 01 — October 2024',
  title: 'Where I Started',
  narrative: 'I enrolled at WGU for my BS in Cybersecurity. I believed if I worked hard enough, opportunities would naturally come.',
  resource: {
    label: 'Why WGU',
    text: 'Competency-based. Self-paced. Industry certifications included in tuition. I finished the BS in six months — but the real journey hadn\'t started yet.',
  },
  gradient: 'dawn',
  setup(ctx) {
    ctx.worldLayer.appendChild(stars({ count: 14 }));
    // Far mountains
    const m = svg('path', {
      d: 'M 0 1080 L 0 500 L 200 380 L 400 460 L 600 320 L 800 420 L 1000 350 L 1200 440 L 1400 360 L 1600 430 L 1800 380 L 1920 410 L 1920 1080 Z',
      fill: '#3D2E45', opacity: 0.55 });
    ctx.worldLayer.appendChild(m);
    // Near hills
    ctx.worldLayer.appendChild(svg('path', {
      d: 'M 0 1080 L 0 750 Q 480 700 960 720 T 1920 750 L 1920 1080 Z',
      fill: '#1F1B2E' }));
    ctx.worldLayer.appendChild(wguDoor({ x: 1700, groundY: 920, subtitle: 'BS CYBERSECURITY' }));
    ctx.worldLayer.appendChild(ground());
  },
  async play(ctx) {
    const { fig } = ctx;
    fig.state.x = 100; fig.state.facing = 1; fig.state.scale = 1.7;
    fig.applyState();

    // Place books on the ground (kept in objectLayer so we can remove them at grab)
    const book1 = book({ x: 600, y: 920, color: '#F4D4A1' });
    const book2 = book({ x: 980, y: 920, color: '#E5B584' });
    const book3 = book({ x: 1340, y: 920, color: '#F4D4A1' });
    book1.setAttribute('id', 'book1');
    book2.setAttribute('id', 'book2');
    book3.setAttribute('id', 'book3');
    ctx.objectLayer.appendChild(book1);
    ctx.objectLayer.appendChild(book2);
    ctx.objectLayer.appendChild(book3);

    await wait(700);

    const STOP_OFFSET = 48;

    // Book 1
    await actions.walkTo(fig, 600 - STOP_OFFSET, { speed: 280 });
    await actions.pickUp(fig, {
      targetX: 600, targetY: 920, hand: 'R', duration: 1500,
      onGrab: () => {
        book1.remove();
        fig.holdItem('R',
          `<rect x="-12" y="-7" width="24" height="14" rx="1.5" fill="#F4D4A1" stroke="#0A0810" stroke-width="1"/>
           <line x1="0" y1="-7" x2="0" y2="7" stroke="#0A0810" stroke-width="0.8"/>`);
      },
    });

    // Book 2
    await actions.walkToCarrying(fig, 980 - STOP_OFFSET, { hand: 'R', speed: 280 });
    await actions.pickUp(fig, {
      targetX: 980, targetY: 920, hand: 'L', duration: 1500,
      onGrab: () => {
        book2.remove();
        fig.holdItem('L',
          `<rect x="-12" y="-7" width="24" height="14" rx="1.5" fill="#E5B584" stroke="#0A0810" stroke-width="1"/>
           <line x1="0" y1="-7" x2="0" y2="7" stroke="#0A0810" stroke-width="0.8"/>`);
      },
    });

    ctx.showResource();

    // Book 3
    await actions.walkToCarrying(fig, 1340 - STOP_OFFSET, { hand: 'R', speed: 280 });
    await actions.pickUp(fig, {
      targetX: 1340, targetY: 920, hand: 'L', duration: 1500,
      onGrab: () => {
        book3.remove();
        fig.holdItem('L',
          `<rect x="-12" y="-7" width="24" height="14" rx="1.5" fill="#E5B584" stroke="#0A0810" stroke-width="1"/>
           <line x1="0" y1="-7" x2="0" y2="7" stroke="#0A0810" stroke-width="0.8"/>
           <rect x="-13" y="-14" width="26" height="7" rx="1.5" fill="#F4D4A1" stroke="#0A0810" stroke-width="1"/>`);
      },
    });

    await actions.walkToCarrying(fig, 1550, { hand: 'R', speed: 280 });
  }
};

// =========================================================================
// SCENE 2 — Stacking Knowledge
// =========================================================================
const SCENE_2 = {
  id: 'scene2',
  chapter: 'CHAPTER 02 — Oct 2024 → Mar 2025',
  title: 'Stacking Knowledge',
  narrative: 'Six months of competency exams, virtual labs, and certification prep. Security+. Network+. A+. The credentials stacked up fast.',
  resource: {
    label: 'WGU Resources — Studying',
    text: 'Pluralsight hands-on labs: app.pluralsight.com/hands-on  •  Alumni library ebooks: wgu.libguides.com/alumnilibrary/ebooks',
  },
  gradient: 'study',
  setup(ctx) {
    // Background ambient details — bookshelves silhouettes
    const wallG = group();
    for (let i = 0; i < 6; i++) {
      wallG.appendChild(svg('rect', { x: 200 + i * 130, y: 200, width: 8, height: 500,
        fill: '#15101E', opacity: 0.5 }));
    }
    ctx.worldLayer.appendChild(wallG);
    // Floor
    ctx.worldLayer.appendChild(svg('rect', { x: 0, y: 920, width: 1920, height: 160, fill: '#1F1B2E' }));
    // Figure will sit at x=860 facing right; desk is to the right at ~915
    const { chair: chairG, desk: deskG } = window.LongWalk.help.deskSetup({
      figureX: 860, facing: 'right', groundY: 920,
      deskWidth: 240,
      deskColor: '#3D2E45', deskAccent: '#5A4055',
    });
    ctx.worldLayer.appendChild(chairG);
    ctx.worldLayer.appendChild(deskG);
    // Book stack on the far end of desk (desk surface is at y=830, deskFront at x=915, depth 240, far end at 1155)
    ctx.worldLayer.appendChild(bookStack({ x: 1090, groundY: 830 }));
    ctx.worldLayer.appendChild(ground());
  },
  async play(ctx) {
    const { fig } = ctx;
    fig.state.x = 100; fig.state.facing = 1; fig.state.scale = 1.7;
    fig.releaseItem('L'); fig.releaseItem('R');
    fig.applyState();

    await wait(500);

    // Walk to desk (sit position is x=860)
    await actions.walkTo(fig, 860, { speed: 280 });
    await actions.sitDown(fig, { duration: 700 });

    await wait(300);

    // Start typing
    const typing = actions.typeAt(fig, { lerpDuration: 400 });

    // Certs fade in one at a time
    await wait(600);
    const certA = certBadge({ x: 460, y: 380, label: 'A+', color: '#5BA8E5' });
    const certN = certBadge({ x: 560, y: 340, label: 'Net+', color: '#9D6FE5' });
    const certS = certBadge({ x: 660, y: 380, label: 'Sec+', color: '#FFB347' });
    ctx.overlayLayer.appendChild(certA);
    ctx.overlayLayer.appendChild(certN);
    ctx.overlayLayer.appendChild(certS);
    await fadeIn(certA, 500);
    await wait(400);
    await fadeIn(certN, 500);
    await wait(400);
    await fadeIn(certS, 500);

    // Concept words floating up
    await wait(400);
    const conceptSpecs = [
      { x: 1300, y: 600, text: 'encryption' },
      { x: 1500, y: 480, text: 'firewalls' },
      { x: 1300, y: 400, text: 'IDS / IPS' },
      { x: 1500, y: 340, text: 'risk assessment' },
      { x: 1340, y: 270, text: 'compliance' },
    ];
    for (const spec of conceptSpecs) {
      const c = conceptWord(spec);
      ctx.overlayLayer.appendChild(c);
      fadeIn(c, 600);
      // Float upward
      const startY = spec.y;
      tween({
        from: startY, to: startY - 60, duration: 3500, easing: EASE.easeOut,
        onUpdate: (y) => c.setAttribute('transform', `translate(${spec.x}, ${y})`),
      });
      await wait(500);
    }

    ctx.showResource();

    // Hold typing
    await wait(2200);
    await typing.stop();

    // Stand up
    await actions.standUp(fig, { duration: 500 });
    await wait(300);
  }
};

// =========================================================================
// Helper: build a generic interview scene
// Long desk across the center; figure stands in front (left side), interviewers behind (right side)
// Their legs are hidden behind the desk so we don't worry about leg geometry
// =========================================================================
function buildInterviewScene(opts) {
  return {
    setup(ctx) {
      // Office floor
      ctx.worldLayer.appendChild(svg('rect', { x: 0, y: 920, width: 1920, height: 160, fill: '#15101E' }));
      // Floor strip with light gradient
      ctx.worldLayer.appendChild(svg('rect', { x: 0, y: 880, width: 1920, height: 40,
        fill: opts.deskAccent || '#5A4055', opacity: 0.15 }));
      // Long meeting desk - extends from x=900 to x=1700
      const deskTopY = 820;
      const deskFrontX = 900;
      const deskW = 800;
      const deskColor = opts.deskColor || '#3D2E45';
      const deskAccent = opts.deskAccent || '#5A4055';
      const legColor = '#15101E';
      // Top
      ctx.worldLayer.appendChild(svg('rect', { x: deskFrontX, y: deskTopY,
        width: deskW, height: 12, fill: deskAccent }));
      // Underside shadow
      ctx.worldLayer.appendChild(svg('rect', { x: deskFrontX, y: deskTopY + 12,
        width: deskW, height: 4, fill: '#0A0810', opacity: 0.45 }));
      // Front + back legs
      ctx.worldLayer.appendChild(svg('rect', { x: deskFrontX + 10, y: deskTopY + 16,
        width: 7, height: 920 - deskTopY - 16, fill: legColor }));
      ctx.worldLayer.appendChild(svg('rect', { x: deskFrontX + deskW - 17, y: deskTopY + 16,
        width: 7, height: 920 - deskTopY - 16, fill: legColor }));
      ctx.worldLayer.appendChild(svg('rect', { x: deskFrontX + 17, y: 900,
        width: deskW - 34, height: 3, fill: legColor, opacity: 0.6 }));
      // Company sign on the back wall
      // Back wall (thin vertical strip at far right edge — gives "wall" feel without being too prominent)
      const wallG = group();
      wallG.appendChild(svg('rect', {
        x: 1820, y: 200, width: 8, height: 720,
        fill: opts.signAccent || '#FFB347', opacity: 0.4,
      }));
      // Sign as a small banner attached to the wall (only the EDGE of the sign is visible in side view)
      // We render it as a small accent stripe + a text label floating near the top of the wall
      const signG = group(`translate(1820, ${280})`);
      // Edge of sign — a small accent rectangle next to the wall
      signG.appendChild(svg('rect', {
        x: -2, y: -30, width: 6, height: 60,
        fill: opts.signColor || '#1F1B2E', stroke: opts.signAccent || '#FFB347', 'stroke-width': 1.5,
      }));
      // Floating text label (architectural shorthand)
      const t = svg('text', {
        x: -20, y: 5, 'text-anchor': 'end',
        'font-family': 'Inter', 'font-size': 18, 'font-weight': 600,
        fill: opts.signAccent || '#FFB347', 'letter-spacing': 4,
      });
      t.textContent = opts.signText;
      signG.appendChild(t);
      // Subtitle/role label
      if (opts.signRole) {
        const role = svg('text', {
          x: -20, y: 26, 'text-anchor': 'end',
          'font-family': 'Inter', 'font-size': 11, 'font-weight': 400,
          fill: '#F4D4A1', 'letter-spacing': 2, opacity: 0.7,
        });
        role.textContent = opts.signRole;
        signG.appendChild(role);
      }
      ctx.worldLayer.appendChild(wallG);
      ctx.worldLayer.appendChild(signG);
      ctx.worldLayer.appendChild(ground());

      // Save these as scene state so play() can reference
      ctx._deskFrontX = deskFrontX;
      ctx._deskTopY = deskTopY;
      ctx._deskW = deskW;
    },
  };
}

// Helper to build seated interviewers behind a desk.
// Their feet are placed BELOW the desk top so the desk hides their legs.
function placeInterviewersBehindDesk(ctx, count) {
  const Figure = window.LongWalk.Figure;
  const interviewerScale = 1.7 * 0.9;
  // Position interviewers behind the desk (at y where their pelvis = desk top y)
  // Figure standing has pelvis at y = baseY - 55*scale = baseY - 49.5
  // We want pelvis at desk-top-y minus a bit (~10) so their head is well above desk
  // pelvis world y = baseY - 49.5 (when standing)
  // We want pelvis world y ~ 760 (well above desk top 820)
  // So baseY = 760 + 49.5 = 810. That puts feet at y=810 (below desk top 820, hidden).
  const baseY = 810;
  const figures = [];
  // Spread across the desk
  const spread = count === 1 ? [1300] :
                 count === 2 ? [1200, 1450] :
                 [1150, 1320, 1490];
  for (let i = 0; i < count; i++) {
    const iv = new Figure({ x: spread[i], y: baseY, scale: interviewerScale, backpack: false });
    iv.face('left'); // facing toward the candidate (on the left)
    // Keep standing pose (legs are hidden behind desk anyway)
    iv.applyState();
    ctx.figureLayer.appendChild(iv.root);
    figures.push(iv);
  }
  return figures;
}

// =========================================================================
// SCENE 3 — Interview 1 (FinTech Bank — ISO position)
// =========================================================================
const SCENE_3 = Object.assign(buildInterviewScene({
  deskX: 1300, deskColor: '#1F2540', deskAccent: '#3A5095',
  signX: 1300, signColor: '#0F1A2E', signAccent: '#5BA8E5',
  signText: 'FINTECH BANK',
}), {
  id: 'scene3',
  chapter: 'CHAPTER 03 — Mid-degree, late 2024',
  title: 'Interview 1',
  narrative: 'I started interviewing during my degree. First was a FinTech bank — ISO position. I felt prepared. I felt confident.',
  resource: null,
  gradient: 'officeBlue',
  async play(ctx) {
    const { fig } = ctx;
    fig.state.x = 100; fig.state.facing = 1; fig.state.scale = 1.7;
    fig.releaseItem('L'); fig.releaseItem('R');
    fig.applyState();

    // Build 3 interviewers behind the desk (legs hidden)
    placeInterviewersBehindDesk(ctx, 3);

    await wait(500);

    // Walk in and stop in front of the desk (desk starts at x=900, figure stops at x=830)
    await actions.walkTo(fig, 830, { speed: 280 });
    fig.face('right');
    await actions.setPosture(fig, 'confident', { duration: 600 });

    await wait(600);

    // Squiggle dialogue (back and forth)
    // Candidate bubble: positioned above and to the right of the figure (between figure and desk)
    const bubble1 = speechBubble({ x: 900, y: 540, width: 130, height: 60, tailDir: 'down-left', lines: 2 });
    ctx.overlayLayer.appendChild(bubble1);
    await fadeIn(bubble1, 300);
    await wait(900);

    // Interviewer bubble: above their heads
    const bubble2 = speechBubble({ x: 1320, y: 540, width: 140, height: 65, tailDir: 'down-right', lines: 2 });
    ctx.overlayLayer.appendChild(bubble2);
    await fadeIn(bubble2, 300);
    await wait(900);

    // Another candidate bubble
    const bubble3 = speechBubble({ x: 900, y: 540, width: 130, height: 80, tailDir: 'down-left', lines: 3 });
    ctx.overlayLayer.appendChild(bubble3);
    fadeOut(bubble1, 200);
    await fadeIn(bubble3, 300);
    await wait(1000);

    fadeOut(bubble2, 200);
    fadeOut(bubble3, 200);

    // Question marks appear above figure's head (figure is at x=830, head at y~700)
    const qm = group(`translate(830, 580)`);
    qm.setAttribute('opacity', 0);
    const q1 = svg('text', { x: 0, y: 0, 'text-anchor': 'middle',
      'font-family': 'Fraunces, serif', 'font-size': 60, fill: '#FFB347' });
    q1.textContent = '?';
    qm.appendChild(q1);
    const q2 = svg('text', { x: 35, y: 25, 'text-anchor': 'middle',
      'font-family': 'Fraunces, serif', 'font-size': 50, fill: '#FFB347' });
    q2.textContent = '?';
    qm.appendChild(q2);
    const q3 = svg('text', { x: -30, y: 20, 'text-anchor': 'middle',
      'font-family': 'Fraunces, serif', 'font-size': 45, fill: '#FFB347' });
    q3.textContent = '?';
    qm.appendChild(q3);
    ctx.overlayLayer.appendChild(qm);
    await fadeIn(qm, 400);

    await wait(600);
    await actions.setPosture(fig, 'slumped', { duration: 800 });

    // REJECTED banner — positioned in the lower-middle area, below the captions, above the figure
    // Captions occupy approx y=0 to y=250. Figure is at y=750-920. So banner at y=480 with bigger font
    fadeOut(qm, 300);
    const banner = outcomeBanner('REJECTED', { x: 960, y: 480, color: '#D4533F' });
    ctx.overlayLayer.appendChild(banner);
    await flashBanner(banner, { hold: 1400 });
    banner.remove();
  }
});

// =========================================================================
// SCENE 4 — Rebuilding
// =========================================================================
const SCENE_4 = {
  id: 'scene4',
  chapter: 'CHAPTER 04 — Adjusting',
  title: 'Rebuilding',
  narrative: 'I went back to the lab. Built systems. Broke them. Built them again. Time passed.',
  resource: {
    label: 'Hands-on practice',
    text: 'WGU includes Pluralsight: app.pluralsight.com/hands-on  •  Career advisor review: careers.wgu.edu/appointment-preparation',
  },
  gradient: 'study',
  setup(ctx) {
    // Wall behind
    ctx.worldLayer.appendChild(svg('rect', { x: 0, y: 920, width: 1920, height: 160, fill: '#1F1B2E' }));
    // Figure sits at x=820, facing right; desk extends right
    const { chair: chairG, desk: deskG } = window.LongWalk.help.deskSetup({
      figureX: 820, facing: 'right', groundY: 920,
      deskWidth: 320, // wider desk for dual monitors
    });
    ctx.worldLayer.appendChild(chairG);
    ctx.worldLayer.appendChild(deskG);
    // Two monitors ON the desk surface (desk top at y=830)
    // Monitor: screen height 95 + neck 14 + base 4 = 113 total. To sit on desk top, top of screen at y=830-113=717
    ctx.worldLayer.appendChild(monitor({ x: 950, topY: 717, height: 95, glow: '#5BA8E5', facing: 'left' }));
    ctx.worldLayer.appendChild(monitor({ x: 1110, topY: 717, height: 95, glow: '#7FD178', facing: 'left' }));
    // Server rack to the right
    const rack = group('translate(1400, 0)');
    rack.appendChild(svg('rect', { x: -50, y: 540, width: 100, height: 380, fill: '#1F1B2E',
      stroke: '#3D2E45', 'stroke-width': 2 }));
    for (let i = 0; i < 6; i++) {
      rack.appendChild(svg('rect', { x: -42, y: 555 + i * 60, width: 84, height: 36,
        fill: '#15101E', stroke: '#3D2E45', 'stroke-width': 1 }));
      rack.appendChild(svg('circle', { cx: -32, cy: 573 + i * 60, r: 3,
        fill: i % 2 ? '#7FD178' : '#FFB347' }));
    }
    ctx.worldLayer.appendChild(rack);
    ctx.worldLayer.appendChild(ground());

    // Sky group for sun/moon swap during play()
    const skyG = group();
    skyG.setAttribute('id', 'skyG_scene4');
    ctx.worldLayer.appendChild(skyG);
  },
  async play(ctx) {
    const { fig } = ctx;
    fig.state.x = 100; fig.state.facing = 1; fig.state.scale = 1.7;
    fig.releaseItem('L'); fig.releaseItem('R');
    fig.applyState();

    // Sun appears initially
    const skyG = document.getElementById('skyG_scene4');
    const sunEl = sun({ x: 1700, y: 220 });
    sunEl.setAttribute('opacity', 1);
    skyG.appendChild(sunEl);

    await wait(500);

    // Walk to desk and sit (sit position is x=820)
    await actions.walkTo(fig, 820, { speed: 280 });
    await actions.sitDown(fig, { duration: 700 });

    // Start typing
    const typing = actions.typeAt(fig, { lerpDuration: 400 });

    ctx.showResource();

    // Time-passes vibe: sun rotates across sky, fades to moon
    await wait(1500);
    // Animate sun moving
    tween({
      from: 0, to: 1, duration: 3500, easing: EASE.easeInOut,
      onUpdate: (p) => {
        const x = 1700 - p * 1400; // sun moves left across the sky
        const y = 220 + Math.abs(p - 0.5) * 60; // arc
        sunEl.setAttribute('transform', `translate(${x}, ${y})`);
        sunEl.setAttribute('opacity', 1 - p);
      }
    });

    await wait(2000);
    // Fade to moon at left side
    const moonEl = moon({ x: 280, y: 200 });
    moonEl.setAttribute('opacity', 0);
    skyG.appendChild(moonEl);
    fadeIn(moonEl, 1200);

    await wait(2500);
    await typing.stop();
    await actions.standUp(fig, { duration: 600 });
    await wait(400);
  }
};

// =========================================================================
// SCENE 5 — Interview 2 (MedTech)
// =========================================================================
const SCENE_5 = Object.assign(buildInterviewScene({
  deskX: 1300, deskColor: '#2A3A30', deskAccent: '#7FD178',
  signX: 1300, signColor: '#15201A', signAccent: '#7FD178',
  signText: 'MEDTECH SYSTEMS',
}), {
  id: 'scene5',
  chapter: 'CHAPTER 05 — Early 2025',
  title: 'Interview 2',
  narrative: 'Next was MedTech — entry-level systems analyst. I walked in armed with everything I\'d built.',
  resource: null,
  gradient: 'officeCold',
  async play(ctx) {
    const { fig } = ctx;
    fig.state.x = 100; fig.state.facing = 1; fig.state.scale = 1.7;
    fig.releaseItem('L'); fig.releaseItem('R');
    fig.applyState();

    placeInterviewersBehindDesk(ctx, 2);

    await wait(500);

    // Walk in to position in front of desk
    await actions.walkTo(fig, 700, { speed: 280 });
    fig.face('right');
    await actions.setPosture(fig, 'confident', { duration: 600 });

    await wait(500);

    // Resume tower rises BETWEEN the candidate and the desk
    const tower = resumeTower({ x: 830, groundY: 920, layers: 8 });
    ctx.objectLayer.appendChild(tower);
    await raiseTower(tower, 1600);

    // Three checkmarks appear next to the tower
    await wait(400);
    const check1 = checkmark({ x: 880, y: 720, size: 28 });
    const check2 = checkmark({ x: 880, y: 650, size: 28 });
    const check3 = checkmark({ x: 880, y: 580, size: 28 });
    ctx.overlayLayer.appendChild(check1);
    ctx.overlayLayer.appendChild(check2);
    ctx.overlayLayer.appendChild(check3);
    await fadeIn(check1, 250);
    await fadeIn(check2, 250);
    await fadeIn(check3, 250);

    await wait(600);

    // Interviewer speech: "overqualified..."
    const bubble = speechBubble({ x: 1320, y: 540, width: 180, height: 70, tailDir: 'down-right', lines: 2 });
    ctx.overlayLayer.appendChild(bubble);
    await fadeIn(bubble, 300);
    await wait(1300);

    // Slump
    await actions.setPosture(fig, 'slumped', { duration: 700 });
    await wait(400);

    // REJECTED banner at lower-middle so it doesn't overlap titles
    fadeOut(bubble, 200);
    fadeOut(check1, 300);
    fadeOut(check2, 300);
    fadeOut(check3, 300);
    fadeOut(tower, 400);
    const banner = outcomeBanner('REJECTED', { x: 960, y: 480, color: '#D4533F' });
    ctx.overlayLayer.appendChild(banner);
    await flashBanner(banner, { hold: 1400 });
    banner.remove();
  }
});

// =========================================================================
// SCENE 6 — Interview 3 (Hospitality Tech)
// =========================================================================
const SCENE_6 = Object.assign(buildInterviewScene({
  deskX: 1300, deskColor: '#3A2A40', deskAccent: '#9D6FE5',
  signX: 1300, signColor: '#201528', signAccent: '#9D6FE5',
  signText: 'HOSPITALITY TECH',
}), {
  id: 'scene6',
  chapter: 'CHAPTER 06 — Spring 2025',
  title: 'Interview 3',
  narrative: 'Hospitality Tech. Another rejection. Same word. I sat down on the curb and pulled out my laptop.',
  resource: {
    label: 'When you\'re stuck',
    text: 'Free WGU resume review: careers.wgu.edu/channels/resumes  •  Career advisor 1-on-1: careers.wgu.edu/appointment-preparation',
  },
  gradient: 'officeWarm',
  async play(ctx) {
    const { fig } = ctx;
    fig.state.x = 100; fig.state.facing = 1; fig.state.scale = 1.7;
    fig.releaseItem('L'); fig.releaseItem('R');
    fig.applyState();

    // Single interviewer behind the desk
    const interviewers = placeInterviewersBehindDesk(ctx, 1);

    await wait(400);

    // Walk to in front of desk
    await actions.walkTo(fig, 830, { speed: 280 });
    fig.face('right');
    await actions.setPosture(fig, 'confident', { duration: 500 });

    await wait(400);

    // Quick rejection
    const bubble = speechBubble({ x: 1320, y: 540, width: 150, height: 70, tailDir: 'down-right', lines: 2 });
    ctx.overlayLayer.appendChild(bubble);
    await fadeIn(bubble, 250);
    await wait(900);

    await actions.setPosture(fig, 'slumped', { duration: 600 });
    fadeOut(bubble, 200);
    const banner = outcomeBanner('REJECTED', { x: 960, y: 480, color: '#D4533F' });
    ctx.overlayLayer.appendChild(banner);
    await flashBanner(banner, { hold: 1100 });
    banner.remove();

    // === Transition to curb-sit ===
    // Fade out the entire office (desk, sign, interviewer) so figure is on an empty curb
    await wait(300);
    // Fade out everything in worldLayer except the ground line
    for (const child of Array.from(ctx.worldLayer.children)) {
      if (child.getAttribute('id') !== 'groundLine') {
        fadeOut(child, 700);
      }
    }
    for (const iv of interviewers) fadeOut(iv.root, 700);

    // Hide title/chapter so it doesn't linger over the curb-sit moment
    const chapterTag = document.getElementById('chapterTag');
    const sceneTitle = document.getElementById('sceneTitle');
    const narrative = document.getElementById('narrative');
    if (chapterTag) chapterTag.classList.remove('show');
    if (sceneTitle) sceneTitle.classList.remove('show');
    if (narrative) narrative.classList.remove('show');

    await wait(700);

    // Figure walks to "curb" position
    fig.face('left');
    await actions.walkTo(fig, 500, { speed: 220 });
    fig.face('right');

    // Sit ON THE GROUND (no chair). Use the same "feet on ground" sitting pose
    // as sitDown but with a deeper hipDrop (lower body), since there's no seat.
    await tween({
      from: 0, to: 1, duration: 800, easing: EASE.easeInOut,
      onUpdate: (p) => {
        fig.state.hipDrop = 0 + p * 35;     // hip drops more than chair-sitting
        fig.state.hipAngL = 0 + p * 85;     // thigh horizontal
        fig.state.hipAngR = 0 + p * 85;
        fig.state.kneeL = 0 + p * 85;       // shin vertical
        fig.state.kneeR = 0 + p * 85;
        fig.state.bodyLean = 0 + p * 10;    // slight forward lean
        fig.applyState();
      }
    });

    await wait(400);

    // Pull out laptop on the figure's lap. Figure sits at x=500 facing right.
    // Laptop sits in front of figure at x=540ish, on the lap (about y=900 - between knees and ground)
    // The screen faces back-LEFT (toward the figure's eyes since figure faces right and looks down at lap)
    const lap = laptop({ x: 540, y: 905, depth: 55, height: 38, facing: 'left' });
    lap.setAttribute('opacity', 0);
    ctx.objectLayer.appendChild(lap);
    await fadeIn(lap, 400);

    // Hands move to typing position (on the laptop on lap)
    await tween({
      from: 0, to: 1, duration: 500, easing: EASE.easeInOut,
      onUpdate: (p) => {
        fig.state.shoulderL = 0 + p * 20;
        fig.state.shoulderR = 0 + p * 20;
        fig.state.elbowL = 0 + p * 75;
        fig.state.elbowR = 0 + p * 75;
        fig.applyState();
      }
    });

    // Show "submitted resume review" — small checkmark above laptop
    await wait(800);
    const submitCheck = checkmark({ x: 540, y: 820, size: 22, color: '#7FD178' });
    ctx.overlayLayer.appendChild(submitCheck);
    await fadeIn(submitCheck, 400);

    ctx.showResource();
    await wait(1500);
  }
});

// =========================================================================
// SCENE 7 — Wall of Silence
// =========================================================================
const SCENE_7 = {
  id: 'scene7',
  chapter: 'CHAPTER 07 — Spring 2025',
  title: 'Wall of Silence',
  narrative: 'I kept applying. Hundreds of applications. Mostly silence. The rejections that did come back were automated — same wording, different logos.',
  resource: {
    label: 'Keep refining',
    text: 'WGU career advisor 1-on-1: careers.wgu.edu/appointment-preparation  •  Ask a Grad mentorship: wgu.protopia.co',
  },
  gradient: 'blueSilence',
  setup(ctx) {
    // Background: dim, isolated feel
    ctx.worldLayer.appendChild(svg('rect', { x: 0, y: 920, width: 1920, height: 160, fill: '#0A0F1F' }));
    // Subtle light from below — like a desk lamp pool
    ctx.worldLayer.appendChild(svg('ellipse', {
      cx: 400, cy: 880, rx: 280, ry: 40,
      fill: '#5BA8E5', opacity: 0.06,
    }));
    ctx.worldLayer.appendChild(ground());
  },
  async play(ctx) {
    const { fig } = ctx;
    fig.state.x = 100; fig.state.facing = 1; fig.state.scale = 1.7;
    fig.releaseItem('L'); fig.releaseItem('R');
    fig.applyState();

    await wait(500);

    // Walk to center-left and sit cross-legged on the ground
    await actions.walkTo(fig, 400, { speed: 240 });
    fig.face('right');

    // Sit on the ground (same as Scene 6 curb-sit but slightly different angles)
    await tween({
      from: 0, to: 1, duration: 800, easing: EASE.easeInOut,
      onUpdate: (p) => {
        fig.state.hipDrop = 0 + p * 35;
        fig.state.hipAngL = 0 + p * 85;
        fig.state.hipAngR = 0 + p * 85;
        fig.state.kneeL = 0 + p * 85;
        fig.state.kneeR = 0 + p * 85;
        fig.state.bodyLean = 0 + p * 8;
        fig.applyState();
      }
    });

    // Place laptop on lap. Figure sits at x=400 facing right.
    // Laptop in front of figure at x=440 on the lap (y=905).
    const lap = window.LongWalk.help.laptop({ x: 440, y: 905, depth: 55, height: 38, facing: 'left' });
    lap.setAttribute('opacity', 0);
    ctx.objectLayer.appendChild(lap);
    await fadeIn(lap, 400);

    // Hands move to typing position on laptop
    await tween({
      from: 0, to: 1, duration: 500, easing: EASE.easeInOut,
      onUpdate: (p) => {
        fig.state.shoulderL = 0 + p * 20;
        fig.state.shoulderR = 0 + p * 20;
        fig.state.elbowL = 0 + p * 75;
        fig.state.elbowR = 0 + p * 75;
        fig.applyState();
      }
    });

    // Email rejection notifications appear one at a time, stacking up vertically on the right
    const rejections = [
      { time: '9:42 AM', company: 'TechCorp' },
      { time: '11:18 AM', company: 'DataSys' },
      { time: '2:03 PM', company: 'CloudOps' },
      { time: '4:30 PM', company: 'Disney', disney: true },
      { time: '6:15 PM', company: 'NetSec Inc.' },
      { time: '8:47 PM', company: 'InfoTech' },
    ];

    let yPos = 240;
    for (const rej of rejections) {
      const notif = window.LongWalk.help.emailNotification({
        x: 1450, y: yPos, width: 320, height: 75,
        company: rej.company, time: rej.time, disney: rej.disney,
      });
      ctx.overlayLayer.appendChild(notif);
      // Slide in from right + fade in
      const startX = 1700;
      notif.setAttribute('transform', `translate(${startX}, ${yPos})`);
      tween({
        from: startX, to: 1450, duration: 500, easing: EASE.easeOut,
        onUpdate: (x) => notif.setAttribute('transform', `translate(${x}, ${yPos})`),
      });
      fadeIn(notif, 500);
      yPos += 95;
      await wait(550);
    }

    ctx.showResource();

    // Hold the moment — figure stays slumped at laptop
    await wait(1200);

    // Final beat: slight slump (the heaviness of accumulated rejections)
    await tween({
      from: fig.state.bodyLean, to: 18,
      duration: 600, easing: EASE.easeInOut,
      onUpdate: (v) => { fig.state.bodyLean = v; fig.applyState(); }
    });

    await wait(800);
  }
};

// =========================================================================
// SCENE 8 — Marriott Hires
// =========================================================================
const SCENE_8 = {
  id: 'scene8',
  chapter: 'CHAPTER 08 — Summer 2025',
  title: 'Marriott',
  narrative: 'A recruiter from Marriott reached out. System Analyst position. Two interviews. They said the magic word: overqualified — and then offered me the job anyway. Passion mattered.',
  resource: {
    label: 'Networking & opportunity',
    text: 'WGU Alumni network and Ask a Grad: wgu.protopia.co  •  WGU career advisor: careers.wgu.edu/appointment-preparation',
  },
  gradient: 'goldOpportunity',
  setup(ctx) {
    // Background floor
    ctx.worldLayer.appendChild(svg('rect', { x: 0, y: 920, width: 1920, height: 160, fill: '#1F1820' }));
    // Back wall (thin vertical strip on the right side — establishes "indoor" feel)
    ctx.worldLayer.appendChild(svg('rect', {
      x: 1820, y: 200, width: 8, height: 720,
      fill: '#FFB347', opacity: 0.4,
    }));
    // Marriott sign — side-view edge marker + floating label
    const signG = group('translate(1820, 280)');
    signG.appendChild(svg('rect', {
      x: -2, y: -36, width: 6, height: 72,
      fill: '#1F1B2E', stroke: '#FFB347', 'stroke-width': 1.5,
    }));
    const t = svg('text', {
      x: -20, y: 5, 'text-anchor': 'end',
      'font-family': 'Inter', 'font-size': 22, 'font-weight': 700,
      fill: '#FFB347', 'letter-spacing': 6,
    });
    t.textContent = 'MARRIOTT';
    signG.appendChild(t);
    const role = svg('text', {
      x: -20, y: 28, 'text-anchor': 'end',
      'font-family': 'Inter', 'font-size': 11, 'font-weight': 400,
      fill: '#F4D4A1', 'letter-spacing': 2, opacity: 0.7,
    });
    role.textContent = 'SYSTEM ANALYST ROLE';
    signG.appendChild(role);
    ctx.worldLayer.appendChild(signG);
    ctx.worldLayer.appendChild(ground());
  },
  async play(ctx) {
    const { fig } = ctx;
    fig.state.x = 100; fig.state.facing = 1; fig.state.scale = 1.7;
    fig.releaseItem('L'); fig.releaseItem('R');
    fig.applyState();

    await wait(400);

    // Walk in from left, stop center-left
    await actions.walkTo(fig, 760, { speed: 280 });
    fig.face('right');
    await actions.setPosture(fig, 'neutral', { duration: 400 });

    // Recruiter walks in from the right
    const Figure = window.LongWalk.Figure;
    const recruiter = new Figure({ x: 1800, y: 920, scale: 1.7 * 0.95, backpack: false });
    recruiter.face('left');
    ctx.figureLayer.appendChild(recruiter.root);
    await actions.walkTo(recruiter, 1160, { speed: 280 });
    recruiter.face('left');

    await wait(400);

    // Dialogue: candidate first
    const bubble1 = speechBubble({ x: 820, y: 540, width: 130, height: 60, tailDir: 'down-left', lines: 2 });
    ctx.overlayLayer.appendChild(bubble1);
    await fadeIn(bubble1, 300);
    await wait(900);

    // Recruiter response
    const bubble2 = speechBubble({ x: 1100, y: 540, width: 140, height: 60, tailDir: 'down-right', lines: 2 });
    ctx.overlayLayer.appendChild(bubble2);
    fadeOut(bubble1, 200);
    await fadeIn(bubble2, 300);
    await wait(900);

    // "Overqualified" moment — but tone is different here
    const bubble3 = speechBubble({ x: 1100, y: 540, width: 160, height: 70, tailDir: 'down-right', lines: 2 });
    ctx.overlayLayer.appendChild(bubble3);
    fadeOut(bubble2, 200);
    await fadeIn(bubble3, 300);
    await wait(1100);

    // Heart inside the candidate's chest (briefly) — passion shows
    await window.LongWalk.actions.showHeart(fig, true, { duration: 500 });
    await wait(800);
    await window.LongWalk.actions.showHeart(fig, false, { duration: 400 });

    fadeOut(bubble3, 200);
    await wait(300);

    // Both step toward each other slightly and shake hands
    // Candidate steps right, recruiter steps left, meeting at ~x=960
    await parallel(
      actions.walkTo(fig, 880, { speed: 200 }),
      actions.walkTo(recruiter, 1040, { speed: 200 }),
    );
    fig.face('right');
    recruiter.face('left');

    await actions.shakeHands(fig, recruiter, {
      handA: 'R', handB: 'R', // both extend right hands
      duration: 1200, hold: 700,
    });

    // HIRED banner
    const banner = outcomeBanner('HIRED', { x: 960, y: 480, color: '#7FD178' });
    ctx.overlayLayer.appendChild(banner);
    await flashBanner(banner, { hold: 1600 });
    banner.remove();

    ctx.showResource();
    await wait(800);
  }
};

// =========================================================================
// SCENE 9 — Continuing to Sharpen
// =========================================================================
const SCENE_9 = {
  id: 'scene9',
  chapter: 'CHAPTER 09 — May 2025 → July 2025',
  title: 'Continuing to Sharpen',
  narrative: 'Working full-time at Marriott. Pursuing my MBA at WGU in parallel. Sharpening the saw.',
  resource: {
    label: 'WGU Alumni resources',
    text: 'Alumni library ebooks: wgu.libguides.com/alumnilibrary/ebooks  •  Pluralsight hands-on labs: app.pluralsight.com/hands-on',
  },
  gradient: 'hotel',
  setup(ctx) {
    // Floor
    ctx.worldLayer.appendChild(svg('rect', { x: 0, y: 920, width: 1920, height: 160, fill: '#1F1B2E' }));
    // Marriott desk (use deskSetup)
    const { chair: chairG, desk: deskG } = window.LongWalk.help.deskSetup({
      figureX: 720, facing: 'right', groundY: 920,
      deskWidth: 340,
    });
    ctx.worldLayer.appendChild(chairG);
    ctx.worldLayer.appendChild(deskG);
    // Monitor on desk (side profile, facing left toward seated figure)
    ctx.worldLayer.appendChild(window.LongWalk.help.monitor({
      x: 880, topY: 730, height: 100, glow: '#5BA8E5', facing: 'left',
    }));
    // Back wall sliver + Marriott sign (side-view edge style)
    ctx.worldLayer.appendChild(svg('rect', {
      x: 1820, y: 200, width: 8, height: 720,
      fill: '#FFB347', opacity: 0.35,
    }));
    const signG = group('translate(1820, 320)');
    signG.appendChild(svg('rect', {
      x: -2, y: -22, width: 6, height: 44,
      fill: '#1F1B2E', stroke: '#FFB347', 'stroke-width': 1.5,
    }));
    const t = svg('text', {
      x: -20, y: 4, 'text-anchor': 'end',
      'font-family': 'Inter', 'font-size': 16, 'font-weight': 700,
      fill: '#FFB347', 'letter-spacing': 4,
    });
    t.textContent = 'MARRIOTT';
    signG.appendChild(t);
    ctx.worldLayer.appendChild(signG);
    ctx.worldLayer.appendChild(ground());
  },
  async play(ctx) {
    const { fig } = ctx;
    fig.state.x = 100; fig.state.facing = 1; fig.state.scale = 1.7;
    fig.releaseItem('L'); fig.releaseItem('R');
    fig.applyState();

    await wait(500);

    // Walk to desk and sit
    await actions.walkTo(fig, 720, { speed: 280 });
    await actions.sitDown(fig, { duration: 700 });

    // Start typing
    const typing = actions.typeAt(fig, { lerpDuration: 400 });

    // MBA books appear on the desk (right side, beyond monitor)
    await wait(1000);
    const mbaBooks = window.LongWalk.help.bookStack({
      x: 1000, groundY: 830, colors: ['#9D6FE5', '#5BA8E5', '#7FD178'],
    });
    mbaBooks.setAttribute('opacity', 0);
    ctx.objectLayer.appendChild(mbaBooks);
    await fadeIn(mbaBooks, 600);

    // Label "MBA" appears above books
    await wait(300);
    const mbaLabel = group('translate(1000, 760)');
    mbaLabel.setAttribute('opacity', 0);
    const labelText = svg('text', {
      x: 0, y: 0, 'text-anchor': 'middle',
      'font-family': 'Inter', 'font-size': 12, 'font-weight': 600,
      fill: '#FFB347', 'letter-spacing': 3,
    });
    labelText.textContent = 'MBA — WGU';
    mbaLabel.appendChild(labelText);
    ctx.overlayLayer.appendChild(mbaLabel);
    await fadeIn(mbaLabel, 400);

    // Date range timeline
    await wait(500);
    const timeline = group('translate(960, 200)');
    timeline.setAttribute('opacity', 0);
    timeline.appendChild(svg('line', {
      x1: -180, y1: 0, x2: 180, y2: 0,
      stroke: '#FFB347', 'stroke-width': 2, 'stroke-opacity': 0.6,
    }));
    timeline.appendChild(svg('circle', { cx: -180, cy: 0, r: 5, fill: '#FFB347' }));
    timeline.appendChild(svg('circle', { cx: 180, cy: 0, r: 5, fill: '#FFB347' }));
    const start = svg('text', {
      x: -180, y: 22, 'text-anchor': 'middle',
      'font-family': 'Inter', 'font-size': 13, 'font-weight': 500,
      fill: '#F4D4A1', 'letter-spacing': 1,
    });
    start.textContent = 'MAY 2025';
    timeline.appendChild(start);
    const end = svg('text', {
      x: 180, y: 22, 'text-anchor': 'middle',
      'font-family': 'Inter', 'font-size': 13, 'font-weight': 500,
      fill: '#F4D4A1', 'letter-spacing': 1,
    });
    end.textContent = 'JULY 2025';
    timeline.appendChild(end);
    ctx.overlayLayer.appendChild(timeline);
    await fadeIn(timeline, 600);

    ctx.showResource();
    await wait(1800);

    // Stop typing, stand up, walk off to the right
    await typing.stop();
    await actions.standUp(fig, { duration: 600 });
    await wait(300);

    // Walk off to the right (calm closing - no phone call here)
    await actions.walkTo(fig, 1900, { speed: 260 });
  }
};

// =========================================================================
// SCENE 10 — The Call (cliffhanger)
// =========================================================================
const SCENE_10 = {
  id: 'scene10',
  chapter: 'CHAPTER 10 — Late Summer 2025',
  title: 'The Call',
  narrative: 'Settled into Marriott. MBA in hand. Then one afternoon, my phone rang.',
  resource: null,
  gradient: 'dawn',
  setup(ctx) {
    // Same dawn landscape as scene 1 (cyclical foreshadowing)
    ctx.worldLayer.appendChild(stars({ count: 12 }));
    ctx.worldLayer.appendChild(svg('path', {
      d: 'M 0 1080 L 0 500 L 200 380 L 400 460 L 600 320 L 800 420 L 1000 350 L 1200 440 L 1400 360 L 1600 430 L 1800 380 L 1920 410 L 1920 1080 Z',
      fill: '#3D2E45', opacity: 0.55,
    }));
    ctx.worldLayer.appendChild(svg('path', {
      d: 'M 0 1080 L 0 750 Q 480 700 960 720 T 1920 750 L 1920 1080 Z',
      fill: '#1F1B2E',
    }));
    ctx.worldLayer.appendChild(ground());
  },
  async play(ctx) {
    const { fig } = ctx;
    fig.state.x = 100; fig.state.facing = 1; fig.state.scale = 1.7;
    fig.state.hasCap = true;  // grad cap visible as figure walks in
    fig.releaseItem('L'); fig.releaseItem('R');
    fig.applyState();

    // Place books on the ground (foreshadowing cyclical continuation)
    const book1 = window.LongWalk.help.book({ x: 720, y: 920, color: '#F4D4A1' });
    const book2 = window.LongWalk.help.book({ x: 950, y: 920, color: '#E5B584' });
    ctx.objectLayer.appendChild(book1);
    ctx.objectLayer.appendChild(book2);

    await wait(500);

    // Walk in (with grad cap visible)
    await actions.walkTo(fig, 600, { speed: 240 });

    // Cap fades off (subtle moment — "the cap is the past, now what's next")
    await tween({
      from: 1, to: 0, duration: 800, easing: EASE.easeInOut,
      onUpdate: (v) => {
        if (fig.cap) fig.cap.setAttribute('opacity', v);
      }
    });
    fig.state.hasCap = false;
    await wait(300);

    // Continue walking toward first book
    await actions.walkTo(fig, 720 - 48, { speed: 220 });

    // Start to bend down to pick up the book — BUT STOP MID-MOTION
    const start = fig.snapshot();
    const FIG = window.LongWalk.FIG_CONST;
    // Target bend (half of full pickup pose)
    const halfCrouchLean = 22; // half of 45
    const halfCrouchDrop = 14; // half of 28
    const halfHipAng = 30;
    const halfKnee = 50;
    const halfShoulderR = 30;
    const halfElbowR = 30;

    await tween({
      from: 0, to: 1, duration: 800, easing: EASE.easeInOut,
      onUpdate: (p) => {
        fig.state.bodyLean = start.bodyLean + (halfCrouchLean - start.bodyLean) * p;
        fig.state.hipDrop = start.hipDrop + (halfCrouchDrop - start.hipDrop) * p;
        fig.state.hipAngL = start.hipAngL + (halfHipAng - start.hipAngL) * p;
        fig.state.hipAngR = start.hipAngR + (halfHipAng - start.hipAngR) * p;
        fig.state.kneeL = start.kneeL + (halfKnee - start.kneeL) * p;
        fig.state.kneeR = start.kneeR + (halfKnee - start.kneeR) * p;
        fig.state.shoulderR = start.shoulderR + (halfShoulderR - start.shoulderR) * p;
        fig.state.elbowR = start.elbowR + (halfElbowR - start.elbowR) * p;
        fig.applyState();
      }
    });

    // Held beat — frozen mid-bend
    await wait(800);

    // Subtle breath — a tiny up-down on the body
    await tween({
      from: 0, to: 1, duration: 700, easing: EASE.easeInOut,
      onUpdate: (p) => {
        fig.state.bodyBob = Math.sin(p * Math.PI) * -3; // breathe in slightly
        fig.applyState();
      }
    });
    fig.state.bodyBob = 0;

    await wait(500);

    // Phone ring icon appears (no logo — ambiguous)
    const phoneRing = group(`translate(${fig.state.x + 60}, 580)`);
    phoneRing.setAttribute('opacity', 0);
    // Phone shape (small handset)
    phoneRing.appendChild(svg('rect', {
      x: -15, y: -20, width: 30, height: 50, rx: 4,
      fill: '#1F1B2E', stroke: '#FFB347', 'stroke-width': 2,
    }));
    phoneRing.appendChild(svg('rect', {
      x: -11, y: -15, width: 22, height: 30, rx: 1,
      fill: '#5BA8E5', opacity: 0.6,
    }));
    // Ring waves
    phoneRing.appendChild(svg('path', {
      d: 'M -32 -25 Q -42 -15 -32 -5',
      stroke: '#FFB347', 'stroke-width': 2.5, fill: 'none',
      'stroke-linecap': 'round',
    }));
    phoneRing.appendChild(svg('path', {
      d: 'M -40 -30 Q -54 -15 -40 0',
      stroke: '#FFB347', 'stroke-width': 2, fill: 'none',
      'stroke-linecap': 'round', opacity: 0.7,
    }));
    phoneRing.appendChild(svg('path', {
      d: 'M 32 -25 Q 42 -15 32 -5',
      stroke: '#FFB347', 'stroke-width': 2.5, fill: 'none',
      'stroke-linecap': 'round',
    }));
    phoneRing.appendChild(svg('path', {
      d: 'M 40 -30 Q 54 -15 40 0',
      stroke: '#FFB347', 'stroke-width': 2, fill: 'none',
      'stroke-linecap': 'round', opacity: 0.7,
    }));
    // Pulse animation
    const pulse = svg('animateTransform', {
      attributeName: 'transform', type: 'scale',
      values: '1;1.1;1', dur: '0.6s', repeatCount: 'indefinite',
      additive: 'sum',
    });
    ctx.overlayLayer.appendChild(phoneRing);
    await fadeIn(phoneRing, 300);

    await wait(1500);  // ring for a moment

    // Figure straightens up and pulls out phone
    const crouched = fig.snapshot();
    await tween({
      from: 0, to: 1, duration: 600, easing: EASE.easeInOut,
      onUpdate: (p) => {
        fig.state.bodyLean = crouched.bodyLean * (1 - p);
        fig.state.hipDrop = crouched.hipDrop * (1 - p);
        fig.state.hipAngL = crouched.hipAngL * (1 - p);
        fig.state.hipAngR = crouched.hipAngR * (1 - p);
        fig.state.kneeL = crouched.kneeL * (1 - p);
        fig.state.kneeR = crouched.kneeR * (1 - p);
        fig.state.shoulderR = crouched.shoulderR * (1 - p);
        fig.state.elbowR = crouched.elbowR * (1 - p);
        fig.applyState();
      }
    });

    // Reach into pocket, pull out phone
    fadeOut(phoneRing, 400);
    await wait(300);

    // Right hand reaches down to pocket area then up to ear
    // Step 1: arm goes down-back (to pocket)
    await tween({
      from: 0, to: 1, duration: 400, easing: EASE.easeInOut,
      onUpdate: (p) => {
        fig.state.shoulderR = 0 + p * 10;
        fig.state.elbowR = 0 + p * 30;
        fig.applyState();
      }
    });
    // Show phone in hand
    fig.holdItem('R', `
      <rect x="-5" y="-12" width="10" height="20" rx="2" fill="#1F1B2E" stroke="#FFB347" stroke-width="1.5"/>
      <rect x="-3" y="-10" width="6" height="14" rx="0.5" fill="#5BA8E5" opacity="0.7"/>
    `);
    await wait(200);

    // Step 2: arm raises phone to ear
    await tween({
      from: 0, to: 1, duration: 700, easing: EASE.easeInOut,
      onUpdate: (p) => {
        fig.state.shoulderR = 10 + p * (75 - 10);  // raise arm to ear level
        fig.state.elbowR = 30 + p * (130 - 30);    // bend elbow fully (hand to ear)
        fig.applyState();
      }
    });

    // Hold the listening pose
    await wait(2000);
  }
};

// =========================================================================
// SCENE 11 — What I'd Tell You
// =========================================================================
const SCENE_11 = {
  id: 'scene11',
  chapter: 'CHAPTER 11 — What I\'d Tell You',
  title: 'What I\'d Tell You',
  narrative: 'If I could go back and tell myself something at the start of this journey, here\'s what it would be.',
  resource: null,  // we'll show takeaways as overlay
  gradient: 'final',
  setup(ctx) {
    // Simple stage — just the ground line and ambient stars
    ctx.worldLayer.appendChild(stars({ count: 18 }));
    ctx.worldLayer.appendChild(svg('rect', { x: 0, y: 920, width: 1920, height: 160, fill: '#1F1B2E' }));
    ctx.worldLayer.appendChild(ground());
  },
  async play(ctx) {
    const { fig } = ctx;
    fig.state.x = 960; fig.state.facing = 1; fig.state.scale = 1.7;
    fig.releaseItem('L'); fig.releaseItem('R');
    fig.applyState();

    // Hide the figure for this final slide — text-only summary
    fig.root.setAttribute('opacity', 0);

    await wait(800);

    // Takeaways list — 8 points, fade in one by one
    const takeaways = [
      'The degree opens doors. The work keeps them open.',
      "Certifications matter, but hands-on practice matters more.",
      "Rejection isn't always about you. Sometimes it's the role.",
      "\"Overqualified\" is sometimes a compliment with bad timing.",
      "Use every WGU resource — career advisors, resume reviews, alumni network.",
      "Network during your degree, not after.",
      'Passion gets you in the door. Skill keeps you there.',
      "Keep applying. Keep studying. Don't stop sharpening.",
    ];

    const listG = group('translate(960, 280)');
    ctx.overlayLayer.appendChild(listG);
    for (let i = 0; i < takeaways.length; i++) {
      const lineG = group(`translate(0, ${i * 56})`);
      lineG.setAttribute('opacity', 0);
      // Number circle
      lineG.appendChild(svg('circle', {
        cx: -380, cy: 0, r: 18,
        fill: '#FFB347', stroke: '#0A0810', 'stroke-width': 1.5,
      }));
      const num = svg('text', {
        x: -380, y: 6, 'text-anchor': 'middle',
        'font-family': 'Inter', 'font-size': 16, 'font-weight': 700,
        fill: '#0A0810',
      });
      num.textContent = (i + 1).toString();
      lineG.appendChild(num);
      // Text
      const t = svg('text', {
        x: -350, y: 7, 'text-anchor': 'start',
        'font-family': 'Fraunces, serif', 'font-size': 22, 'font-style': 'italic',
        'font-weight': 300, fill: '#F4D4A1',
      });
      t.textContent = takeaways[i];
      lineG.appendChild(t);
      listG.appendChild(lineG);
      fadeIn(lineG, 600);
      await wait(550);
    }

    // After all takeaways, fade in a resource cluster at the bottom
    await wait(800);
    const resourcesG = group('translate(960, 870)');
    resourcesG.setAttribute('opacity', 0);
    const title = svg('text', {
      x: 0, y: -54, 'text-anchor': 'middle',
      'font-family': 'Inter', 'font-size': 11, 'font-weight': 600,
      fill: '#FFB347', 'letter-spacing': 4,
    });
    title.textContent = 'WGU RESOURCES THAT HELPED';
    resourcesG.appendChild(title);
    const lines = [
      'Career advisor: careers.wgu.edu/appointment-preparation',
      'Resume reviews: careers.wgu.edu/channels/resumes',
      'Pluralsight labs: app.pluralsight.com/hands-on',
      'Alumni library: wgu.libguides.com/alumnilibrary/ebooks',
      'Ask a Grad mentorship: wgu.protopia.co',
    ];
    for (let i = 0; i < lines.length; i++) {
      const t = svg('text', {
        x: 0, y: -30 + i * 16, 'text-anchor': 'middle',
        'font-family': 'Inter', 'font-size': 13, 'font-weight': 300,
        fill: '#F4D4A1',
      });
      t.textContent = lines[i];
      resourcesG.appendChild(t);
    }
    // GitHub link
    const gh = svg('text', {
      x: 0, y: 60, 'text-anchor': 'middle',
      'font-family': 'Inter', 'font-size': 14, 'font-weight': 500,
      fill: '#FFB347', 'letter-spacing': 2,
    });
    gh.textContent = 'github.com/zeewilliams';
    resourcesG.appendChild(gh);
    ctx.overlayLayer.appendChild(resourcesG);
    await fadeIn(resourcesG, 800);

    await wait(1500);
  }
};

// === EXPORTS ===
window.LongWalk.scenes = [
  SCENE_1, SCENE_2, SCENE_3, SCENE_4, SCENE_5, SCENE_6,
  SCENE_7, SCENE_8, SCENE_9, SCENE_10, SCENE_11
];

})();
