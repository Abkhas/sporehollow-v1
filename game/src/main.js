// The entry point of SPOREHOLLOW: boots the canvas, holds the title screen and the run, and
// routes input. ?shot=cover|fight|map|boss|end (and &seed=N) stages a screenshot scene through
// the same rules the game plays, so every screenshot is a real render of the game's own code.
import { Run } from './run.js';
import { stageShot } from './shots.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { W, H } from './theme.js';

const canvas = document.getElementById('game');
const renderer = new Renderer(canvas, W, H);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 1) || 1;

let app;
if (shot) {
  app = stageShot(shot, seed);
} else {
  app = { mode: 'title', run: null, seed, hover: -1, selectedCard: -1, selectedFoe: 0, toast: '', flash: 0 };
  if (params.get('codex')) {
    app.mode = 'codex';
    app.codex = { codexTab: Number(params.get('codex')) - 1 || 0, codexPage: Number(params.get('page') ?? 0) };
  }
}

const input = new Input(canvas, W, H);
// A shot may pin the pointer (&px=&py=) so hover states render in a headless screenshot.
if (shot && params.get('px') !== null) {
  input.x = Number(params.get('px'));
  input.y = Number(params.get('py'));
}
// A shot may also ask for the proof strip (&proof=1) on any screen.
if (shot && params.get('proof') !== null) app.proof = true;

function newRun(seedValue) {
  app = { ...app, mode: 'run', run: new Run(seedValue), hover: -1, selectedCard: -1, selectedFoe: 0, toast: '' };
}

function runScreen() {
  return app.run ? app.run.screen : 'title';
}

function frame(t) {
  const dt = Math.min(0.05, (t - (frame.last ?? t)) / 1000);
  frame.last = t;
  if (app.run) {
    app.run.tick?.(dt);
    if (app.flash > 0) app.flash = Math.max(0, app.flash - dt * 2);
  }
  renderer.draw(app, input, dt);
  if (!shot) requestAnimationFrame(frame);
  else window.__sporehollow_drawn = true;
}

function handlePointer(click) {
  const hit = renderer.hitTest(app, input);
  if (!hit) return;
  if (app.mode === 'codex') {
    if (hit.kind === 'codexTab') {
      app.codex.codexTab = hit.index;
      app.codex.codexPage = 0;
    }
    if (hit.kind === 'codexPage') app.codex.codexPage = Math.max(0, (app.codex.codexPage ?? 0) + hit.delta);
    return;
  }
  const run = app.run;
  if (hit.kind === 'start') {
    newRun(app.seed);
    return;
  }
  if (hit.kind === 'codex') {
    app.mode = 'codex';
    app.codex = { codexTab: 0 };
    return;
  }
  if (!run) return;
  if (run.screen === 'map' && hit.kind === 'room') {
    run.enterRoom(hit.room);
    return;
  }
  if (run.screen === 'combat') {
    if (hit.kind === 'card') {
      if (app.selectedCard === hit.index) {
        run.playCard(hit.index, app.selectedFoe);
        app.selectedCard = -1;
      } else {
        app.selectedCard = hit.index;
      }
      return;
    }
    if (hit.kind === 'foe') {
      app.selectedFoe = hit.index;
      if (app.selectedCard >= 0) {
        run.playCard(app.selectedCard, hit.index);
        app.selectedCard = -1;
      }
      return;
    }
    if (hit.kind === 'endturn') {
      app.selectedCard = -1;
      run.endTurn();
      return;
    }
    if (hit.kind === 'deck') {
      app.overlay = app.overlay === 'deck' ? null : 'deck';
      return;
    }
    if (hit.kind === 'guide') {
      app.overlay = app.overlay === 'guide' ? null : 'guide';
      return;
    }
    if (hit.kind === 'ledger') {
      app.overlay = app.overlay === 'ledger' ? null : 'ledger';
      return;
    }
  }
  if (run.screen === 'reward' && hit.kind === 'rewardCard') {
    run.takeReward(hit.index);
    return;
  }
  if (run.screen === 'reward' && hit.kind === 'compost') {
    run.compostReward();
    return;
  }
  if (run.screen === 'reward' && hit.kind === 'prune') {
    run.pruneReward();
    return;
  }
  if (run.screen === 'treasure' && hit.kind === 'take') {
    run.takeTreasure();
    return;
  }
  if (run.screen === 'treasure' && hit.kind === 'compost') {
    run.compostTreasure();
    return;
  }
  if (run.screen === 'rest') {
    if (hit.kind === 'restCompost') run.restCompost();
    if (hit.kind === 'restGraft') run.restGraft();
    if (hit.kind === 'restPrune') run.restPrune();
    return;
  }
  if (run.screen === 'event' && hit.kind === 'eventChoice') {
    run.chooseEvent(hit.index);
    return;
  }
  if (run.screen === 'select' && hit.kind === 'deckCard') {
    run.selectCard(hit.uid);
    return;
  }
  if (run.screen === 'select' && hit.kind === 'cancel') {
    run.cancelSelect();
    return;
  }
  if ((run.screen === 'gameover' || run.screen === 'victory') && hit.kind === 'again') {
    newRun(app.seed + 1);
  }
  if (hit.kind === 'title') {
    app.mode = 'title';
    app.run = null;
  }
  if (hit.kind === 'overlay') app.overlay = null;
}

canvas.addEventListener('pointerdown', (event) => {
  const rect = canvas.getBoundingClientRect();
  input.setPointer((event.clientX - rect.left) * (W / rect.width), (event.clientY - rect.top) * (H / rect.height), true);
  handlePointer(true);
});
canvas.addEventListener('pointermove', (event) => {
  const rect = canvas.getBoundingClientRect();
  input.setPointer((event.clientX - rect.left) * (W / rect.width), (event.clientY - rect.top) * (H / rect.height), false);
});
window.addEventListener('keydown', (event) => {
  const run = app.run;
  if (app.mode === 'codex') {
    if (event.key === 'Escape') app.mode = 'title';
    if (event.key === 'Tab') {
      event.preventDefault();
      app.codex.codexTab = (app.codex.codexTab + 1) % 4;
      app.codex.codexPage = 0;
    }
    if (event.key >= '1' && event.key <= '4') {
      app.codex.codexTab = Number(event.key) - 1;
      app.codex.codexPage = 0;
    }
    if (event.key === 'ArrowRight') app.codex.codexPage = (app.codex.codexPage ?? 0) + 1;
    if (event.key === 'ArrowLeft') app.codex.codexPage = Math.max(0, (app.codex.codexPage ?? 0) - 1);
    return;
  }
  if (event.key === 'Enter' && !run) {
    newRun(app.seed);
    return;
  }
  if (event.key === 'c' && !run) {
    app.mode = 'codex';
    app.codex = { codexTab: 0 };
    return;
  }
  if (!run) return;
  if (run.screen === 'combat') {
    if (event.key >= '1' && event.key <= '9') {
      app.selectedCard = Number(event.key) - 1;
    } else if (event.key === 'e' || event.key === ' ') {
      event.preventDefault();
      app.selectedCard = -1;
      run.endTurn();
    } else if (event.key === 'd') {
      app.overlay = app.overlay === 'deck' ? null : 'deck';
    } else if (event.key === 'f') {
      app.overlay = app.overlay === 'guide' ? null : 'guide';
    } else if (event.key === 'l') {
      app.overlay = app.overlay === 'ledger' ? null : 'ledger';
    }
  }
  if ((run.screen === 'gameover' || run.screen === 'victory') && event.key === 'Enter') newRun(app.seed + 1);
});

// Expose the app for the screenshot harness and a debug console.
window.sporehollow = { get app() { return app; }, renderer };

if (shot || app.mode === 'codex') frame(performance.now());
else requestAnimationFrame(frame);
