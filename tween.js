/* ============================================================
   tween.js — animation engine
   ------------------------------------------------------------
   Every animation in the app is built from `tween()` calls.
   A tween animates a number from `from` to `to` over `duration`
   ms using an easing function, calling `onUpdate(value)` every
   frame and `onComplete()` when done.

   Tweens can be composed:
   - `parallel(t1, t2, t3)` runs them together
   - `sequence(t1, t2, t3)` runs them one after another
   - both return a Promise that resolves when the whole thing is done

   Easings: `linear`, `easeInOut`, `easeOut`, `easeIn`, `bounce`
   ============================================================ */

(function() {
'use strict';

const EASE = {
  linear: t => t,
  easeIn:  t => t * t,
  easeOut: t => 1 - Math.pow(1 - t, 2),
  easeInOut: t => t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2)/2,
  bounce: t => {
    // Slight overshoot then settle — good for "landing" things
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t-1, 3) + c1 * Math.pow(t-1, 2);
  },
  // Eases for body motion — slow ramp up and down
  body: t => t < 0.5
    ? 4 * t * t * t
    : 1 - Math.pow(-2*t + 2, 3) / 2,
};

// Track all active tweens so we can cancel them on scene change
const _activeTweens = new Set();

function tween(opts) {
  const {
    from = 0,
    to = 1,
    duration = 500,
    easing = EASE.easeInOut,
    onUpdate = () => {},
    onComplete = () => {},
    delay = 0,
  } = opts;

  return new Promise((resolve) => {
    let cancelled = false;
    const handle = { cancel: () => { cancelled = true; resolve(); } };
    _activeTweens.add(handle);

    function run() {
      const start = performance.now();
      function step(now) {
        if (cancelled) { _activeTweens.delete(handle); return; }
        const elapsed = now - start;
        const t = Math.min(1, elapsed / duration);
        const eased = easing(t);
        const value = from + (to - from) * eased;
        onUpdate(value);
        if (t < 1) {
          requestAnimationFrame(step);
        } else {
          _activeTweens.delete(handle);
          onComplete();
          resolve();
        }
      }
      requestAnimationFrame(step);
    }

    if (delay > 0) {
      const timer = setTimeout(run, delay);
      handle.cancel = () => {
        cancelled = true;
        clearTimeout(timer);
        _activeTweens.delete(handle);
        resolve();
      };
    } else {
      run();
    }
  });
}

// Cancel every running tween. Used on scene change.
function cancelAllTweens() {
  for (const h of _activeTweens) h.cancel();
  _activeTweens.clear();
}

// Run multiple tweens (or promises) in parallel. Resolves when all finish.
function parallel(...promises) {
  return Promise.all(promises);
}

// Run sequentially. Each `step` is a function returning a promise.
async function sequence(...steps) {
  for (const step of steps) {
    if (typeof step === 'function') await step();
    else await step;
  }
}

// Wait for ms milliseconds. Cancellable via cancelAllTweens.
function wait(ms) {
  return new Promise(resolve => {
    let cancelled = false;
    const handle = { cancel: () => { cancelled = true; resolve(); } };
    _activeTweens.add(handle);
    const timer = setTimeout(() => {
      _activeTweens.delete(handle);
      if (!cancelled) resolve();
    }, ms);
    handle.cancel = () => {
      cancelled = true;
      clearTimeout(timer);
      _activeTweens.delete(handle);
      resolve();
    };
  });
}

// A "loop tween" that runs forever (e.g. walk cycle, breathing).
// Returns a handle with `.stop()`.
function loop(opts) {
  const { duration = 1000, easing = EASE.easeInOut, onUpdate = () => {} } = opts;
  let stopped = false;
  const handle = { stop: () => { stopped = true; } };
  _activeTweens.add({ cancel: handle.stop });

  function cycle() {
    if (stopped) return;
    const start = performance.now();
    function step(now) {
      if (stopped) return;
      const elapsed = now - start;
      const t = (elapsed % duration) / duration;
      const eased = easing(t);
      onUpdate(eased, elapsed);
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  cycle();
  return handle;
}

// Export to window so other scripts can use without modules
window.LongWalk = window.LongWalk || {};
window.LongWalk.tween = tween;
window.LongWalk.parallel = parallel;
window.LongWalk.sequence = sequence;
window.LongWalk.wait = wait;
window.LongWalk.loop = loop;
window.LongWalk.cancelAllTweens = cancelAllTweens;
window.LongWalk.EASE = EASE;

})();
