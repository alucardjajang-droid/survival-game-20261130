// Ember Isle game state: days, hunger, gathering, crafting, wolves and score.
// One full day lasts DAY_LEN seconds; night is the last NIGHT_LEN of it.

import { makeRng, rngRange, rngInt, clamp, dist } from './rng.js';
import { buildWorld, nearestNode, WORLD_W, WORLD_H } from './world.js';
import { makePlayer, makeWolf, updatePlayer, updateWolf, wolfBite } from './entities.js';
import { SoundBank } from './audio.js';

export const DAY_LEN = 120;
export const NIGHT_LEN = 48;
export const GATHER_RANGE = 78;
export const FIRE_COST = { wood: 5, stone: 3 };
export const SHELTER_COST = { wood: 10, stone: 5 };

export class Game {
  constructor(seed) {
    this.seed = seed || 1;
    this.rng = makeRng(this.seed);
    this.world = buildWorld(this.seed);
    this.player = makePlayer(this.world.cx, this.world.cy + 40);
    this.sounds = new SoundBank();
    this.mode = 'title'; // title | playing | paused | over
    this.day = 1;
    this.clock = 8; // seconds into the day
    this.score = 0;
    this.kills = 0;
    this.gathered = 0;
    this.wolves = [];
    this.fires = [];
    this.shelters = [];
    this.floats = [];
    this.messages = [];
    this.rain = 0;
    this.rainTimer = rngRange(this.rng, 30, 70);
    this.spawnedTonight = 0;
    this.wolvesTonight = 0;
    this.time = 0;
    this.shot = null;
    this.deaths = 0;
    this.nightAnnounced = false;
    this.dawnAnnounced = false;
  }

  isNight() {
    return this.clock > DAY_LEN - NIGHT_LEN;
  }

  daylight() {
    // 1 at noon, 0 at deep night.
    const t = this.clock / DAY_LEN;
    if (t < 0.55) return 1;
    if (t < 0.68) return 1 - (t - 0.55) / 0.13;
    if (t < 0.92) return 0;
    return (t - 0.92) / 0.08;
  }

  start() {
    this.mode = 'playing';
    this.sounds.ensure();
    this.sounds.dawn();
    this.say('Day 1 — gather wood, stone and berries before dark.');
  }

  say(text) {
    this.messages.unshift({ text, t: 5 });
    if (this.messages.length > 4) this.messages.pop();
  }

  float(x, y, text, color) {
    this.floats.push({ x, y, text, color: color || '#fff', t: 1.1 });
  }

  togglePause() {
    if (this.mode === 'playing') this.mode = 'paused';
    else if (this.mode === 'paused') this.mode = 'playing';
  }

  gameOver() {
    this.mode = 'over';
    this.deaths++;
    this.sounds.gameOver();
  }

  restart() {
    const seed = this.seed;
    const shot = this.shot;
    const fresh = new Game(seed);
    fresh.shot = shot;
    this.world = fresh.world;
    this.player = fresh.player;
    this.day = 1;
    this.clock = 8;
    this.score = 0;
    this.kills = 0;
    this.gathered = 0;
    this.wolves = [];
    this.fires = [];
    this.shelters = [];
    this.floats = [];
    this.messages = [];
    this.rain = 0;
    this.spawnedTonight = 0;
    this.wolvesTonight = 0;
    this.mode = 'playing';
    this.nightAnnounced = false;
    this.dawnAnnounced = false;
    this.say('Day 1 — gather wood, stone and berries before dark.');
  }

  nearestShelter() {
    let best = null;
    let bestD = 90;
    for (const s of this.shelters) {
      const d = dist(this.player.x, this.player.y, s.x, s.y);
      if (d < bestD) { bestD = d; best = s; }
    }
    return best;
  }

  sleep() {
    const s = this.nearestShelter();
    if (!s) return;
    this.sounds.sleep();
    this.day++;
    this.clock = 8;
    this.player.hp = clamp(this.player.hp + 30, 0, 100);
    this.player.hunger = clamp(this.player.hunger - 15, 0, 100);
    this.wolves = [];
    this.spawnedTonight = 0;
    this.score += 50;
    this.say(`You slept safely. Day ${this.day} dawns — the island is yours again.`);
    this.sounds.dawn();
  }

  eatBerries() {
    const p = this.player;
    if (p.berries <= 0) {
      this.say('No berries to eat — pick some from the bushes.');
      return;
    }
    p.berries--;
    p.hunger = clamp(p.hunger + 25, 0, 100);
    this.sounds.eat();
    this.float(p.x, p.y - 26, '+25 hunger', '#ffb347');
  }

  craftFire() {
    const p = this.player;
    if (p.wood < FIRE_COST.wood || p.stone < FIRE_COST.stone) {
      this.say(`A campfire needs ${FIRE_COST.wood} wood and ${FIRE_COST.stone} stone.`);
      return;
    }
    p.wood -= FIRE_COST.wood;
    p.stone -= FIRE_COST.stone;
    this.fires.push({ x: p.x + 34 * p.face, y: p.y + 10, lit: true, flick: 0 });
    this.score += 20;
    this.sounds.craft();
    this.float(p.x, p.y - 30, 'Campfire built!', '#ffb347');
    this.say('Campfire lit — wolves keep their distance from its light.');
  }

  craftShelter() {
    const p = this.player;
    if (p.wood < SHELTER_COST.wood || p.stone < SHELTER_COST.stone) {
      this.say(`A shelter needs ${SHELTER_COST.wood} wood and ${SHELTER_COST.stone} stone.`);
      return;
    }
    p.wood -= SHELTER_COST.wood;
    p.stone -= SHELTER_COST.stone;
    this.shelters.push({ x: p.x + 40 * p.face, y: p.y + 8 });
    this.score += 40;
    this.sounds.craft();
    this.float(p.x, p.y - 30, 'Shelter built!', '#ffb347');
    this.say('Shelter built — press E beside it at night to sleep till dawn.');
  }

  gather() {
    const p = this.player;
    if (p.gatherCd > 0) return;
    const tree = nearestNode(this.world.trees, p.x, p.y, GATHER_RANGE);
    const rock = nearestNode(this.world.rocks, p.x, p.y, GATHER_RANGE);
    const bush = nearestNode(this.world.bushes, p.x, p.y, GATHER_RANGE);
    let node = null;
    let bestD = GATHER_RANGE;
    for (const cand of [tree, rock, bush]) {
      if (!cand) continue;
      const d = dist(p.x, p.y, cand.x, cand.y);
      if (d < bestD) { bestD = d; node = cand; }
    }
    if (!node) return;
    p.gatherCd = 0.42;
    node.hp--;
    this.gathered++;
    if (node.kind === 'tree') {
      p.wood += 2;
      this.sounds.chop();
      this.float(node.x, node.y - 34, '+2 wood', '#c98f4e');
    } else if (node.kind === 'rock') {
      p.stone += 2;
      this.sounds.rockHit();
      this.float(node.x, node.y - 30, '+2 stone', '#b8c4cc');
    } else {
      const take = Math.min(2, node.berries);
      node.berries -= take;
      p.berries += take;
      this.sounds.pickup();
      this.float(node.x, node.y - 30, `+${take} berries`, '#ff6b81');
    }
    if (node.hp <= 0 || (node.kind === 'bush' && node.berries <= 0)) {
      const list = node.kind === 'tree' ? this.world.trees : node.kind === 'rock' ? this.world.rocks : this.world.bushes;
      const i = list.indexOf(node);
      if (i >= 0) list.splice(i, 1);
      this.float(node.x, node.y - 50, node.kind === 'bush' ? 'Bush picked clean' : 'Cleared!', '#ffffff');
    }
  }

  swingAxe() {
    const p = this.player;
    if (p.swingCd > 0) return;
    p.swing = 0.28;
    p.swingCd = 0.45;
    this.sounds.swing();
    const reach = 72;
    const ax = p.x + Math.cos(p.face > 0 ? 0 : Math.PI) * 30;
    for (let i = this.wolves.length - 1; i >= 0; i--) {
      const w = this.wolves[i];
      if (dist(ax, p.y, w.x, w.y) < reach) {
        w.hp--;
        w.flash = 0.25;
        w.x += (w.x - p.x) * 0.35;
        w.y += (w.y - p.y) * 0.35;
        this.sounds.wolfHit();
        this.float(w.x, w.y - 24, 'Hit!', '#ffd166');
        if (w.hp <= 0) {
          this.wolves.splice(i, 1);
          this.kills++;
          this.score += 25;
          this.float(w.x, w.y - 40, 'Wolf driven off! +25', '#ffd166');
          this.say('A wolf yelps and flees into the dark.');
        }
      }
    }
  }

  spawnWolves() {
    const night = this.isNight();
    if (!night) {
      this.spawnedTonight = 0;
      this.wolvesTonight = 0;
      return;
    }
    if (this.wolvesTonight === 0) this.wolvesTonight = Math.min(2 + Math.floor(this.day / 2), 6);
    if (this.spawnedTonight >= this.wolvesTonight) return;
    if (this.wolves.length >= this.wolvesTonight) return;
    const a = rngRange(this.rng, 0, 6.283);
    const r = rngRange(this.rng, 420, 560);
    const x = clamp(this.player.x + Math.cos(a) * r, 60, WORLD_W - 60);
    const y = clamp(this.player.y + Math.sin(a) * r, 60, WORLD_H - 60);
    const w = makeWolf(x, y, 3);
    this.wolves.push(w);
    this.spawnedTonight++;
    if (!w.howled) {
      w.howled = true;
      this.sounds.howl();
    }
  }

  update(dt, input) {
    this.time += dt;
    for (const c of this.world.clouds) {
      c.x += c.v * dt;
      if (c.x > WORLD_W + 120) c.x = -120;
    }
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.t -= dt;
      f.y -= 22 * dt;
      if (f.t <= 0) this.floats.splice(i, 1);
    }
    for (let i = this.messages.length - 1; i >= 0; i--) {
      const m = this.messages[i];
      m.t -= dt;
      if (m.t <= 0) this.messages.splice(i, 1);
    }
    if (this.mode !== 'playing') return;

    this.clock += dt;
    if (this.clock >= DAY_LEN) {
      this.clock = 0;
      this.day++;
      this.dawnAnnounced = false;
      this.nightAnnounced = false;
      this.score += 100;
      this.sounds.dawn();
      this.say(`Day ${this.day} — you survived the night! +100`);
    }
    if (this.isNight() && !this.nightAnnounced) {
      this.nightAnnounced = true;
      this.sounds.dusk();
      this.say('Night falls — wolves hunt in the dark. Stay near your fire!');
    }

    this.rainTimer -= dt;
    if (this.rainTimer <= 0) {
      this.rain = this.rain > 0 ? 0 : rngRange(this.rng, 8, 20);
      this.rainTimer = this.rain > 0 ? this.rain : rngRange(this.rng, 45, 90);
      if (this.rain > 0) this.say('Rain rolls in over the island.');
    }

    const p = this.player;
    updatePlayer(p, input, dt, this.world);

    p.hunger -= dt * (100 / 240);
    if (p.hunger <= 0) {
      p.hunger = 0;
      p.hp -= dt * 2.2;
      if (rngInt(this.rng, 0, 600) === 0) this.say('You are starving! Eat berries (key 3).');
    } else if (p.hunger > 50 && !this.isNight()) {
      p.hp = clamp(p.hp + dt * 0.8, 0, 100);
    }
    let nearFire = false;
    for (const f of this.fires) {
      f.flick += dt * 9;
      if (dist(p.x, p.y, f.x, f.y) < 150) nearFire = true;
    }
    if (nearFire && this.isNight()) p.hp = clamp(p.hp + dt * 1.5, 0, 100);

    if (input.gather) this.gather();
    if (input.swing) this.swingAxe();
    if (input.craftFire) this.craftFire();
    if (input.craftShelter) this.craftShelter();
    if (input.eat) this.eatBerries();
    if (input.sleep) this.sleep();

    this.spawnWolves();
    for (const w of this.wolves) updateWolf(w, p, this.fires, dt, this.world);
    for (const w of this.wolves) {
      if (wolfBite(w, p)) {
        this.sounds.hurt();
        this.float(p.x, p.y - 30, '-8 HP', '#ff5a5a');
      }
    }
    if (p.hp <= 0) {
      p.hp = 0;
      this.gameOver();
    }
  }
}
