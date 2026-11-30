// Deterministic screenshot states for Ember Isle, driven by ?shot=.
// start: title screen. play: mid-game at dusk with a fire, a shelter and a
// wolf closing in. end: the game-over screen after two hard nights.

import { makeWolf } from './entities.js';

export function applyShot(game, shot) {
  game.shot = shot;
  if (shot === 'start') {
    game.mode = 'title';
    return;
  }
  if (shot === 'play') {
    game.mode = 'playing';
    game.day = 2;
    game.clock = 96; // dusk: the light is going, night is close
    game.score = 340;
    game.gathered = 21;
    game.kills = 1;
    const p = game.player;
    p.x = game.world.cx + 60;
    p.y = game.world.cy + 30;
    p.hp = 82;
    p.hunger = 64;
    p.wood = 12;
    p.stone = 7;
    p.berries = 5;
    game.fires.push({ x: p.x + 70, y: p.y + 40, lit: true, flick: 0 });
    game.shelters.push({ x: p.x - 90, y: p.y + 60 });
    const w = makeWolf(p.x + 220, p.y - 60, 3);
    w.state = 'hunt';
    game.wolves.push(w);
    const w2 = makeWolf(p.x - 260, p.y + 140, 3);
    w2.state = 'stalk';
    game.wolves.push(w2);
    game.say('Dusk on day 2 — the wolves are coming. Stay near your fire!');
    game.say('Campfire built — wolves keep their distance from its light.');
    return;
  }
  if (shot === 'end') {
    game.mode = 'over';
    game.day = 3;
    game.score = 610;
    game.gathered = 34;
    game.kills = 3;
    const p = game.player;
    p.hp = 0;
    p.hunger = 8;
    p.wood = 4;
    p.stone = 2;
    p.berries = 0;
    game.fires.push({ x: p.x + 60, y: p.y + 30, lit: true, flick: 0 });
    game.wolves.push(makeWolf(p.x + 90, p.y - 40, 3));
    return;
  }
  game.mode = 'title';
}
