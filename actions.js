/* ============================================================
   actions.js — high-level character actions
   ------------------------------------------------------------
   Each action is an async function. It animates the figure
   over time using tweens. Actions are composable.

   - walkTo(fig, x, opts)      walk to world x position
   - stop(fig)                 graceful stop (one more half-step)
   - pickUp(fig, opts)         crouch, reach, grab, stand
   - putDown(fig, opts)        crouch, place, stand
   - sitAt(fig, opts)          walk to position, then sit
   - standUpFrom(fig)          stand up from sitting
   - typeAt(fig, opts)         (must be sitting) animate typing
   - shakeHands(figA, figB, meetX)  both lean in and meet hands
   - slumpFromConfident(fig)   gradual shoulder roll
   - reachForward(fig, hand, targetWorldX, targetWorldY)
   - face(fig, direction)
   - setMood(fig, mood)        sets internal posture flags
   ============================================================ */

(function() {
'use strict';

const { tween, parallel, sequence, wait, loop, EASE } = window.LongWalk;

// === WALK ===
// A persistent walk loop. Starts a leg/arm cycle in the figure state.
// Returns a "walk handle" with a `.stop()` you can await.
// The handle also exposes `setSpeed()` for variable pace.
function startWalkCycle(fig, opts = {}) {
  const stepDuration = opts.stepDuration || 580; // ms for one full leg cycle
  let cycleStart = performance.now();
  let stopped = false;
  let stopPromiseResolve = null;
  const stopPromise = new Promise(r => { stopPromiseResolve = r; });

  // Save state at cycle start so we can blend at start/stop
  const initialState = fig.snapshot();
  let isStopping = false;
  let stopT = 0; // 0..1 blend back to neutral

  function frame() {
    if (stopped) return;
    const now = performance.now();
    const elapsed = now - cycleStart;
    const t = (elapsed % stepDuration) / stepDuration;

    // Phase: 0..1 over one full stride (both feet move once)
    // Use sine waves for smooth motion
    const phaseAngle = t * Math.PI * 2;
    const phase = Math.sin(phaseAngle);        // -1..1
    const phase2 = Math.cos(phaseAngle);       // -1..1

    // Legs swing in opposite phases
    const hipAngL_target = phase * 24;
    const hipAngR_target = -phase * 24;

    // Knees bend most during forward swing (when hip angle is positive and moving forward)
    // Left knee bends in first half (when hipL is swinging forward)
    // The knee should bend most when the leg is at the apex of forward swing
    const swingL = Math.max(0, Math.sin(phaseAngle));
    const swingR = Math.max(0, -Math.sin(phaseAngle));
    const kneeL_target = swingL * 38;
    const kneeR_target = swingR * 38;

    // Arms swing opposite to same-side leg (counter-rotation)
    const shoulderL_target = -phase * 17;
    const shoulderR_target = phase * 17;
    // Elbows have base bend, more during forward swing
    const elbowL_target = 18 + swingR * 16;
    const elbowR_target = 18 + swingL * 16;

    // Body bobs — peaks DOWN at heel-strike (t=0 and t=0.5), UP between
    // Use absolute cosine: high when feet are crossing
    const bodyBob_target = (Math.abs(phase2) - 0.5) * 3;

    // If stopping, blend toward neutral over 200ms
    if (isStopping) {
      stopT = Math.min(1, (now - (cycleStart + stopT * 200)) / 200);
    }

    fig.state.hipAngL = hipAngL_target;
    fig.state.hipAngR = hipAngR_target;
    fig.state.kneeL = kneeL_target;
    fig.state.kneeR = kneeR_target;
    fig.state.shoulderL = shoulderL_target;
    fig.state.shoulderR = shoulderR_target;
    fig.state.elbowL = elbowL_target;
    fig.state.elbowR = elbowR_target;
    fig.state.bodyBob = bodyBob_target;

    fig.applyState();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return {
    stop() {
      stopped = true;
      // Blend back to neutral pose smoothly
      return tween({
        from: 0, to: 1,
        duration: 280,
        easing: EASE.easeOut,
        onUpdate: (p) => {
          // Lerp current state toward neutral standing
          const curL = fig.state.hipAngL, curR = fig.state.hipAngR;
          const curKL = fig.state.kneeL, curKR = fig.state.kneeR;
          const curSL = fig.state.shoulderL, curSR = fig.state.shoulderR;
          const curEL = fig.state.elbowL, curER = fig.state.elbowR;
          const curBob = fig.state.bodyBob;
          fig.state.hipAngL = curL * (1 - p);
          fig.state.hipAngR = curR * (1 - p);
          fig.state.kneeL = curKL * (1 - p);
          fig.state.kneeR = curKR * (1 - p);
          fig.state.shoulderL = curSL * (1 - p);
          fig.state.shoulderR = curSR * (1 - p);
          fig.state.elbowL = curEL * (1 - p);
          fig.state.elbowR = curER * (1 - p);
          fig.state.bodyBob = curBob * (1 - p);
          fig.applyState();
        }
      });
    }
  };
}

// === walkTo ===
// Walk figure to world x position, then stop.
// Plays walk cycle while moving, then smoothly stops.
async function walkTo(fig, targetX, opts = {}) {
  const startX = fig.state.x;
  const distance = Math.abs(targetX - startX);
  // Walking speed: 250 px/sec in viewBox units. Adjustable.
  const speed = opts.speed || 250;
  const duration = (distance / speed) * 1000;

  // Set facing
  if (targetX > startX) fig.face('right');
  else if (targetX < startX) fig.face('left');

  // Start walk cycle
  const walk = startWalkCycle(fig, opts);

  // Tween position
  await tween({
    from: startX, to: targetX,
    duration: duration,
    easing: EASE.linear,
    onUpdate: (x) => {
      fig.state.x = x;
      fig.applyState();
    }
  });

  // Stop walk
  await walk.stop();
}

// === IK SOLVERS ===

// Two-bone arm IK. Given shoulder position S, target T, upper arm length a, forearm b,
// returns { shoulderAngle, elbowBend } such that hand lands on T (or as close as reachable).
//
// shoulderAngle is measured from straight-down (+Y), positive = swing in +X direction.
// elbowBend is how much the forearm rotates BACK from being colinear with upper arm.
//
// IK convention: the elbow points OPPOSITE to the swing direction (natural human elbow).
// For a right arm reaching forward+down, the elbow points up+back.
//
// Returns null if target is utterly unreachable (only when shoulder == target).
function solveArmIK(shoulder, target, a, b, elbowSign = 1) {
  const dx = target.x - shoulder.x;
  const dy = target.y - shoulder.y;
  let d = Math.sqrt(dx * dx + dy * dy);
  // Clamp d to max reach to avoid NaN when target is out of reach
  const maxReach = a + b;
  const minReach = Math.abs(a - b);
  const dClamped = Math.max(minReach + 0.01, Math.min(maxReach - 0.01, d));

  // Inner angle at the elbow (between upper arm and forearm)
  // Law of cosines: cos(θ_inner) = (a² + b² - d²) / (2ab)
  const cosInner = (a*a + b*b - dClamped*dClamped) / (2*a*b);
  const theta_inner = Math.acos(Math.max(-1, Math.min(1, cosInner)));
  const elbowBendRad = Math.PI - theta_inner; // 0 = straight arm, π = fully folded

  // Angle from shoulder to target direction, measured from straight-down (+Y axis)
  // atan2(x, y) gives angle from +Y axis, positive toward +X
  const directionAngle = Math.atan2(dx, dy);

  // Offset angle from S-T line to upper arm direction
  // sin(offset) / b = sin(theta_inner) / d  (law of sines)
  // offset = asin(b * sin(theta_inner) / d)
  const offsetMag = Math.asin(Math.min(1, b * Math.sin(theta_inner) / dClamped));
  // elbowSign controls which way the elbow bends (up vs down relative to S-T line)
  const upperArmAngle = directionAngle - elbowSign * offsetMag;

  return {
    shoulderAngle: upperArmAngle * 180 / Math.PI,
    elbowBend: elbowBendRad * 180 / Math.PI,
    reaches: d <= maxReach,
  };
}

// Two-bone leg IK. Given hip position H, foot position F, thigh a, shin b,
// returns { hipAngle, kneeBend } such that the foot is at F.
// For legs, kneeSign should be -1 in our convention (knee bends FORWARD/+X for natural human).
function solveLegIK(hip, foot, a, b, kneeSign = -1) {
  const dx = foot.x - hip.x;
  const dy = foot.y - hip.y;
  let d = Math.sqrt(dx * dx + dy * dy);
  const maxReach = a + b;
  const minReach = Math.abs(a - b);
  const dClamped = Math.max(minReach + 0.01, Math.min(maxReach - 0.01, d));

  const cosInner = (a*a + b*b - dClamped*dClamped) / (2*a*b);
  const theta_inner = Math.acos(Math.max(-1, Math.min(1, cosInner)));
  const kneeBendRad = Math.PI - theta_inner;

  const directionAngle = Math.atan2(dx, dy);
  const offsetMag = Math.asin(Math.min(1, b * Math.sin(theta_inner) / dClamped));
  const thighAngle = directionAngle - kneeSign * offsetMag;

  return {
    hipAngle: thighAngle * 180 / Math.PI,
    kneeBend: kneeBendRad * 180 / Math.PI,
  };
}

window.LongWalk.solveArmIK = solveArmIK;
window.LongWalk.solveLegIK = solveLegIK;


// === pickUp ===
// Stylized "crouch + reach toward ground" pose. The figure squats with knees
// bent and torso leaning forward, with one arm reaching down toward the target.
// The hand reaches as far as the figure proportions allow — at the grab moment,
// the world's book disappears and the hand "holds" it from then on.
//
// IMPORTANT: caller positions figure so its feet stop about 25 units SHORT of
// the target. The figure won't actually touch the book — the motion sells it.
//
// opts: { targetX, targetY, hand: 'L'|'R', onGrab: () => {...}, duration: 1400 }
async function pickUp(fig, opts) {
  const hand = opts.hand || 'R';
  const duration = opts.duration || 1400;
  const onGrab = opts.onGrab || (() => {});

  const start = fig.snapshot();

  // === Crouch geometry ===
  // Pelvis lowers significantly. Feet stay on the ground (via leg IK).
  // Body leans forward 45°. Reaching arm extends down + forward.
  const crouchLean = 45;
  const crouchDrop = 28;
  const footSpread = 7;  // feet a bit wider than hips for stability

  // Solve leg IK to keep feet on ground at the chosen spread
  const FIG = window.LongWalk.FIG_CONST;
  const pelvisY_crouch = FIG.pelvisY + crouchDrop;
  const hipL_pos = { x: -FIG.shoulderWidth, y: pelvisY_crouch };
  const hipR_pos = { x:  FIG.shoulderWidth, y: pelvisY_crouch };
  const footL_pos = { x: -footSpread, y: 0 };
  const footR_pos = { x:  footSpread, y: 0 };
  const legL_IK = solveLegIK(hipL_pos, footL_pos, FIG.thigh, FIG.shin, -1);
  const legR_IK = solveLegIK(hipR_pos, footR_pos, FIG.thigh, FIG.shin, -1);

  // Reach arm: aim down+forward. We can't quite reach the ground, so aim
  // the hand at a point slightly above the actual book. The reach motion
  // sells the action; the book teleports at the grab moment.
  // We aim the hand at approximately (28, -8) in figure-local — just above
  // the ground in front of the feet.
  const handAimX = 28;
  const handAimY = -8;

  // Compute the shoulder location after crouch+lean for the IK solve
  const leanRad = crouchLean * Math.PI / 180;
  const sinL = Math.sin(leanRad), cosL = Math.cos(leanRad);
  const torsoLen = FIG.shoulderY - FIG.pelvisY;
  function rotateAround(p, sin, cos, anchor) {
    return { x: anchor.x + (p.x*cos - p.y*sin), y: anchor.y + (p.x*sin + p.y*cos) };
  }
  const pelvisLoc = { x: 0, y: pelvisY_crouch };
  const shoulderR_pos = rotateAround({ x:  FIG.shoulderWidth, y: torsoLen }, sinL, cosL, pelvisLoc);
  const shoulderL_pos = rotateAround({ x: -FIG.shoulderWidth, y: torsoLen }, sinL, cosL, pelvisLoc);
  const reachShoulder = hand === 'R' ? shoulderR_pos : shoulderL_pos;

  const arm_IK = solveArmIK(reachShoulder, { x: handAimX, y: handAimY },
                            FIG.upperArm, FIG.forearm, 1);
  // arm_IK.shoulderAngle is in WORLD frame; convert to body-relative
  const reachShoulderAngle = arm_IK.shoulderAngle - crouchLean;
  const reachElbowBend = arm_IK.elbowBend;

  const target = {
    bodyLean: crouchLean,
    hipDrop: crouchDrop,
    hipAngL: legL_IK.hipAngle,
    hipAngR: legR_IK.hipAngle,
    kneeL: legL_IK.kneeBend,
    kneeR: legR_IK.kneeBend,
    shoulderL: hand === 'L' ? reachShoulderAngle : -10,
    shoulderR: hand === 'R' ? reachShoulderAngle : 10,
    elbowL: hand === 'L' ? reachElbowBend : 25,
    elbowR: hand === 'R' ? reachElbowBend : 25,
  };

  // Phase 1: crouch + reach (50%)
  await tween({
    from: 0, to: 1,
    duration: duration * 0.5,
    easing: EASE.easeInOut,
    onUpdate: (p) => {
      for (const k of ['bodyLean','hipDrop','hipAngL','hipAngR','kneeL','kneeR',
                       'shoulderL','shoulderR','elbowL','elbowR']) {
        fig.state[k] = start[k] + (target[k] - start[k]) * p;
      }
      fig.applyState();
    }
  });

  // Phase 2: brief grab (hand visually overlaps book, book teleports to hand)
  await wait(80);
  onGrab();
  await wait(120);

  // Phase 3: stand back up with arm bent in carry pose
  const crouched = fig.snapshot();
  const standState = {
    bodyLean: 0, hipDrop: 0,
    hipAngL: 0, hipAngR: 0, kneeL: 0, kneeR: 0,
    shoulderL: hand === 'L' ? 18 : 0,
    shoulderR: hand === 'R' ? 18 : 0,
    elbowL: hand === 'L' ? 78 : 0,
    elbowR: hand === 'R' ? 78 : 0,
  };

  await tween({
    from: 0, to: 1,
    duration: duration * 0.45,
    easing: EASE.easeInOut,
    onUpdate: (p) => {
      for (const k of Object.keys(standState)) {
        fig.state[k] = crouched[k] + (standState[k] - crouched[k]) * p;
      }
      fig.applyState();
    }
  });
}

// === Variant of walkTo that also keeps one arm in "holding" pose ===
// Use this when figure is carrying a book.
async function walkToCarrying(fig, targetX, opts = {}) {
  const holdHand = opts.hand || 'R';
  const startX = fig.state.x;
  const distance = Math.abs(targetX - startX);
  const speed = opts.speed || 250;
  const duration = (distance / speed) * 1000;

  if (targetX > startX) fig.face('right');
  else if (targetX < startX) fig.face('left');

  // Carry walk cycle: same as normal walk but the holding arm stays mostly bent and forward
  let stopped = false;
  let cycleStart = performance.now();
  const stepDuration = 580;

  function frame() {
    if (stopped) return;
    const now = performance.now();
    const elapsed = now - cycleStart;
    const t = (elapsed % stepDuration) / stepDuration;
    const phaseAngle = t * Math.PI * 2;
    const phase = Math.sin(phaseAngle);
    const phase2 = Math.cos(phaseAngle);

    fig.state.hipAngL = phase * 24;
    fig.state.hipAngR = -phase * 24;
    const swingL = Math.max(0, Math.sin(phaseAngle));
    const swingR = Math.max(0, -Math.sin(phaseAngle));
    fig.state.kneeL = swingL * 38;
    fig.state.kneeR = swingR * 38;

    if (holdHand === 'R') {
      // Right arm holds book — stays at hold pose with subtle bob
      fig.state.shoulderR = 12 + phase * 2;
      fig.state.elbowR = 60;
      // Left arm swings normally
      fig.state.shoulderL = -phase * 14;
      fig.state.elbowL = 18 + swingR * 16;
    } else {
      fig.state.shoulderL = -12 - phase * 2;
      fig.state.elbowL = 60;
      fig.state.shoulderR = phase * 14;
      fig.state.elbowR = 18 + swingL * 16;
    }

    fig.state.bodyBob = (Math.abs(phase2) - 0.5) * 3;
    fig.applyState();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  await tween({
    from: startX, to: targetX,
    duration: duration,
    easing: EASE.linear,
    onUpdate: (x) => { fig.state.x = x; }
  });
  stopped = true;
  // Smooth stop
  await tween({
    from: 0, to: 1, duration: 250, easing: EASE.easeOut,
    onUpdate: (p) => {
      fig.state.hipAngL *= (1 - p);
      fig.state.hipAngR *= (1 - p);
      fig.state.kneeL *= (1 - p);
      fig.state.kneeR *= (1 - p);
      fig.state.bodyBob *= (1 - p);
      // shoulder L/R swing settles
      if (holdHand === 'R') {
        const curSL = fig.state.shoulderL;
        const curEL = fig.state.elbowL;
        fig.state.shoulderL = curSL * (1 - p);
        fig.state.elbowL = 0 + (curEL - 0) * (1 - p);
        fig.state.shoulderR = 12;
        fig.state.elbowR = 60;
      } else {
        const curSR = fig.state.shoulderR;
        const curER = fig.state.elbowR;
        fig.state.shoulderR = curSR * (1 - p);
        fig.state.elbowR = 0 + (curER - 0) * (1 - p);
        fig.state.shoulderL = -12;
        fig.state.elbowL = 60;
      }
      fig.applyState();
    }
  });
}

// =================================================================
// === ADDITIONAL ACTIONS for Scenes 2-11 ===
// =================================================================

// Set a "rest pose" — all angles to neutral standing
function _restPose() {
  return {
    bodyLean: 0, hipDrop: 0, bodyBob: 0,
    shoulderL: 0, shoulderR: 0, elbowL: 0, elbowR: 0,
    hipAngL: 0, hipAngR: 0, kneeL: 0, kneeR: 0,
  };
}

// Tween from current state to target state over duration
function _tweenPose(fig, targetState, duration = 600, easing = EASE.easeInOut) {
  const start = fig.snapshot();
  return tween({
    from: 0, to: 1, duration, easing,
    onUpdate: (p) => {
      for (const k of Object.keys(targetState)) {
        if (typeof targetState[k] === 'number' && typeof start[k] === 'number') {
          fig.state[k] = start[k] + (targetState[k] - start[k]) * p;
        } else {
          fig.state[k] = targetState[k];
        }
      }
      fig.applyState();
    }
  });
}

// === sitDown ===
// Animates from standing to sitting (knees fold, pelvis lowers, body slightly forward).
// Caller should position the chair under the figure beforehand.
// opts: { duration: 700 }
async function sitDown(fig, opts = {}) {
  const dur = opts.duration || 700;
  // Sit pose: thigh horizontal (hipAng=85°), shin vertical (kneeBend=85°).
  // This puts the feet on the ground at figure-local y≈0.
  await _tweenPose(fig, {
    bodyLean: 5, hipDrop: 25,
    hipAngL: 85, hipAngR: 85, kneeL: 85, kneeR: 85,
    shoulderL: 0, shoulderR: 0, elbowL: 0, elbowR: 0,
    bodyBob: 0,
  }, dur);
}

// === standUp ===
// Animates from sitting back to standing.
async function standUp(fig, opts = {}) {
  const dur = opts.duration || 700;
  await _tweenPose(fig, _restPose(), dur);
}

// === sitAt ===
// Walk to a world x position, then sit down (positions feet at deskX - some offset).
async function sitAt(fig, deskX, opts = {}) {
  const sitX = opts.sitX !== undefined ? opts.sitX : deskX - 50;
  await walkTo(fig, sitX, { speed: opts.walkSpeed || 220 });
  await sitDown(fig, { duration: opts.duration || 700 });
}

// === typeAt ===
// While sitting, raise both arms to forward "hands on keyboard" position and
// keep them there with a subtle finger-tapping animation until stopped.
// Returns a handle with `.stop()` you can await.
function typeAt(fig, opts = {}) {
  // First lerp arms into typing position (parallel with sitting body)
  const lerpDuration = opts.lerpDuration || 400;
  const start = fig.snapshot();
  // With the new elbow convention (elbow points back, forearm continues forward):
  // For typing on a desk in side view:
  //   shoulderAngle ≈ 15° (upper arm hangs nearly down with slight forward tilt)
  //   elbowBend ≈ 80° (forearm extends nearly horizontal forward)
  // This produces: elbow down-back, forearm horizontal forward (palm/hands on desk)
  const typingPose = {
    shoulderL: 15, shoulderR: 15,
    elbowL: 80, elbowR: 80,
  };
  let stopped = false;
  let stoppedResolve = null;
  const stoppedPromise = new Promise(r => { stoppedResolve = r; });

  // Phase 1: move into typing position
  const phase1 = tween({
    from: 0, to: 1, duration: lerpDuration,
    onUpdate: (p) => {
      fig.state.shoulderL = start.shoulderL + (typingPose.shoulderL - start.shoulderL) * p;
      fig.state.shoulderR = start.shoulderR + (typingPose.shoulderR - start.shoulderR) * p;
      fig.state.elbowL = start.elbowL + (typingPose.elbowL - start.elbowL) * p;
      fig.state.elbowR = start.elbowR + (typingPose.elbowR - start.elbowR) * p;
      fig.applyState();
    }
  });

  // Phase 2: ongoing subtle "typing" motion — alternating tiny elbow flexes
  let loopHandle = null;
  phase1.then(() => {
    if (stopped) return;
    loopHandle = loop({
      duration: 300,
      easing: EASE.linear,
      onUpdate: (t) => {
        if (stopped) return;
        const phase = Math.sin(t * Math.PI * 2);
        // Alternate small elbow flexes (subtle)
        fig.state.elbowL = 80 + phase * 3;
        fig.state.elbowR = 80 - phase * 3;
        fig.state.shoulderL = 15 + phase * 1.5;
        fig.state.shoulderR = 15 - phase * 1.5;
        fig.applyState();
      }
    });
  });

  return {
    async stop(returnTo = null) {
      stopped = true;
      if (loopHandle) loopHandle.stop();
      // If a return pose is provided, lerp to it
      if (returnTo) {
        await _tweenPose(fig, returnTo, opts.unlerpDuration || 350);
      }
      stoppedResolve();
    },
    promise: stoppedPromise,
  };
}

// === setPosture ===
// Adjust postural mood: 'confident', 'neutral', 'slumped', 'defeated'
async function setPosture(fig, mood, opts = {}) {
  const dur = opts.duration || 600;
  const target = (() => {
    switch (mood) {
      case 'confident':
        return { bodyLean: -3, shoulderL: -8, shoulderR: 8, elbowL: 0, elbowR: 0 };
      case 'neutral':
        return { bodyLean: 0, shoulderL: 0, shoulderR: 0, elbowL: 0, elbowR: 0 };
      case 'slumped':
        return { bodyLean: 12, shoulderL: 8, shoulderR: -8, elbowL: 5, elbowR: 5 };
      case 'defeated':
        return { bodyLean: 18, shoulderL: 12, shoulderR: -12, elbowL: 8, elbowR: 8 };
      default:
        return _restPose();
    }
  })();
  await _tweenPose(fig, target, dur);
}

// === slumpFromConfident ===
// Quick way to express the "interview going badly" beat
async function slumpFromConfident(fig, opts = {}) {
  await setPosture(fig, 'slumped', opts);
}

// === shakeHands ===
// Two figures meet at a midpoint, both lean in, hands meet.
// Then both straighten back.
async function shakeHands(figA, figB, opts = {}) {
  const dur = opts.duration || 1200;
  // Both lean forward slightly and extend handshake hand
  // figA uses right hand to shake, figB uses left hand (mirror image)
  const handA = opts.handA || 'R';
  const handB = opts.handB || 'L';

  await parallel(
    _tweenPose(figA, {
      bodyLean: 10,
      [handA === 'R' ? 'shoulderR' : 'shoulderL']: handA === 'R' ? 78 : -78,
      [handA === 'R' ? 'elbowR' : 'elbowL']: 55,
    }, dur * 0.5),
    _tweenPose(figB, {
      bodyLean: 10,
      [handB === 'R' ? 'shoulderR' : 'shoulderL']: handB === 'R' ? 78 : -78,
      [handB === 'R' ? 'elbowR' : 'elbowL']: 55,
    }, dur * 0.5),
  );

  // Hold the handshake for a beat
  await wait(opts.hold || 500);

  // Both retract back
  await parallel(
    _tweenPose(figA, {
      bodyLean: 0,
      [handA === 'R' ? 'shoulderR' : 'shoulderL']: 0,
      [handA === 'R' ? 'elbowR' : 'elbowL']: 0,
    }, dur * 0.5),
    _tweenPose(figB, {
      bodyLean: 0,
      [handB === 'R' ? 'shoulderR' : 'shoulderL']: 0,
      [handB === 'R' ? 'elbowR' : 'elbowL']: 0,
    }, dur * 0.5),
  );
}

// === reachTo ===
// Generic "reach toward a world point with a hand" — used for picking up
// items at desk-height, reaching to phone, etc.
async function reachTo(fig, hand, worldX, worldY, opts = {}) {
  const dur = opts.duration || 600;
  const FIG = window.LongWalk.FIG_CONST;
  const local = fig.localOf({ x: worldX, y: worldY });
  // Compute shoulder location in figure-local (assuming current body lean)
  const lean = fig.state.bodyLean * Math.PI / 180;
  const sinL = Math.sin(lean), cosL = Math.cos(lean);
  const torsoLen = FIG.shoulderY - FIG.pelvisY;
  const pelvisY = FIG.pelvisY + fig.state.hipDrop;
  const swSign = hand === 'R' ? 1 : -1;
  const shoulderX = (swSign * FIG.shoulderWidth) * cosL + (-torsoLen) * sinL;
  const shoulderY = pelvisY + torsoLen * cosL + (swSign * FIG.shoulderWidth) * sinL;
  const ik = window.LongWalk.solveArmIK(
    { x: shoulderX, y: shoulderY }, local,
    FIG.upperArm, FIG.forearm, hand === 'R' ? 1 : -1);
  const shAng = ik.shoulderAngle - fig.state.bodyLean;
  await _tweenPose(fig, {
    [hand === 'R' ? 'shoulderR' : 'shoulderL']: shAng,
    [hand === 'R' ? 'elbowR' : 'elbowL']: ik.elbowBend,
  }, dur);
}

// === showHeart ===
// Show or hide the heart icon inside the chest. With scale animation.
async function showHeart(fig, on = true, opts = {}) {
  const dur = opts.duration || 500;
  fig.state.heartVisible = true;
  await tween({
    from: on ? 0 : 1, to: on ? 1 : 0,
    duration: dur,
    easing: EASE.easeOut,
    onUpdate: (v) => {
      fig.state.heartScale = v;
      fig.applyState();
    }
  });
  if (!on) fig.state.heartVisible = false;
  fig.applyState();
}

window.LongWalk.actions = {
  walkTo,
  walkToCarrying,
  pickUp,
  startWalkCycle,
  sitDown,
  standUp,
  sitAt,
  typeAt,
  setPosture,
  slumpFromConfident,
  shakeHands,
  reachTo,
  showHeart,
  _tweenPose,
  _restPose,
};

})();
