"use strict";
// Each game's own settings. What a game can offer is listed here; what the player chose is kept in Store.
const Opt = (() => {
  const LV = { nebula: 6, blocks: 15, snake: 8, bricks: 8, dust: 8, jelly: 9, duck: 8, rocks: 8, puddle: 8, bubble: 14, tanks: 12, rover: 12, bomb: 6, mole: 8, crate: 15, dungeon: 8, pong: 8, lander: 8, chopper: 6, umbrella: 8, bugs: 8, trails: 6, ladder: 6, hills: 6, hockey: 8, eggs: 8, bop: 8, beat: 6, pairs: 7, mines: 8, slime: 6, four: 6, flip: 5, pipes: 8 }, CLEVER = "pong trails bomb hills hockey slime four flip".split(" ");
  // which number holds the lives, and how many you normally get
  const LF = { nebula: ["lives", 3], snake: ["lives", 3], bricks: ["lives", 3], robo: ["hp", 3], dust: ["lives", 4], jelly: ["lives", 3], duck: ["lives", 4], rocks: ["lives", 3], puddle: ["hp", 4], tanks: ["lives", 3], rover: ["lives", 4], bomb: ["lives", 3], pinball: ["lives", 3, "BALLS"], mole: ["lives", 3], claw: ["coins", 10, "COINS"], crate: ["lives", 3], towers: ["hp", 15], scrap: ["each", 3], dungeon: ["hearts", 3, "HEARTS"], lander: ["lives", 3], chopper: ["lives", 3], bugs: ["lives", 3], trails: ["lives", 3], ladder: ["lives", 3], eggs: ["lives", 3], copycat: ["lives", 3], mines: ["lives", 3], four: ["lives", 3], flip: ["lives", 3], pipes: ["lives", 3] };
  const AUTO = "nebula jelly rocks tanks chopper umbrella mole".split(" "), CLOCK = "puddle duck crate pairs sunset ski bop".split(" "), YES = ["OFF", "ON"];
  // extras: key, name, choices shown, values, the usual one
  const MORE = {
    rover: [["fly", "JET PACK", ["FLOATY", "NORMAL", "SNAPPY"], [0, 1, 2], 1]], blocks: [["ghost", "LANDING GUIDE", YES, [0, 1], 1]], bubble: [["aim", "AIMING LINE", YES, [0, 1], 1]], sunset: [["gas", "AUTO GO", YES, [0, 1], 0]],
    nebula: [["mode", "GAME", ["NORMAL", "ENDLESS"], [1, 0], 1], ["skill", "SKILL", ["EASY", "NORMAL", "HARD"], [0, 1, 2], 1]],
    pong: [["first", "FIRST TO", ["3", "5", "7", "11"], [3, 5, 7, 11], 7]], hockey: [["first", "FIRST TO", ["3", "5", "7", "11"], [3, 5, 7, 11], 7]], bomb: [["mode", "GAME", ["BATTLE", "TEAMS", "ADVENTURE"], [0, 1, 2], 0], ["rivals", "RIVALS", ["1", "2", "3"], [1, 2, 3], 3], ["cart", "WHEN YOU ARE OUT", ["SIT AND WATCH", "THROW BOMBS", "WIN A WAY BACK"], [0, 1, 2], 2], ["rounds", "ROUNDS TO WIN", ["1", "3", "5"], [1, 3, 5], 3]], towers: [["map", "MAP", ["SURPRISE", "1", "2", "3"], [-1, 0, 1, 2], -1]],
  };
  const SPEEDS = [50, 60, 70, 80, 90, 100, 110, 120, 135, 150, 175, 200];
  function list(gm) { if (!gm.make) return []; const id = gm.id, o = [["speed", "GAME SPEED", SPEEDS.map(s => s === 100 ? "NORMAL" : s < 100 ? "SLOWER -" + (100 - s) : "FASTER +" + (s - 100)), SPEEDS, 100]]; if (LF[id]) { const [, d, n] = LF[id], v = [...new Set(id === "towers" ? [5, 10, 15, 25, 40] : [1, 2, 3, 4, 5, 7, 9, 15, 20])].filter(x => id !== "dungeon" || x < 8); if (!v.includes(d)) v.push(d); v.sort((a, b) => a - b); o.push(["lives", n || "LIVES", v.map(String), v, d]); } if (LV[id]) { const v = Array.from({ length: LV[id] }, (_, i) => i + 1); o.push(["level", CLEVER.includes(id) ? "RIVAL SKILL" : "START AT LEVEL", v.map(String), v, 1]); } if (CLOCK.includes(id)) o.push(["clock", "TIME LIMIT", YES, [0, 1], 1]); if (AUTO.includes(id)) o.push(["auto", "AUTO FIRE", YES, [0, 1], 0]); o.push(...(MORE[id] || []), ["tune", "MUSIC", YES, [0, 1], 1]); return o; }
  let now = null; const kept = id => Store.d.opt[id] || {}, read = (gm, o) => kept(gm.id)[o[0]] ?? o[4];
  return {
    list, read, mode: gm => list(gm).find(o => o[0] === "mode"), board(gm) { const o = this.mode(gm), v = o ? read(gm, o) : 0; return gm.id + (v ? ":" + v : ""); }, start(gm) { now = gm; }, stop() { now = null; },
    // Demos on the wall always play the normal game
    val(k, usual) { return now ? kept(now.id)[k] ?? usual : usual; }, level() { return now && LV[now.id] ? this.val("level", 1) : 1; },
    turn(gm, o, by, round) { const v = o[3], i = v.indexOf(read(gm, o)), n = round ? (i + by + v.length) % v.length : clamp(i + by, 0, v.length - 1); if (n === i) return false; const k = Store.d.opt[gm.id] ??= {}; if (v[n] === o[4]) delete k[o[0]]; else k[o[0]] = v[n]; if (!Object.keys(k).length) delete Store.d.opt[gm.id]; Store.save(); return true; },
    text(gm, o) { return o[2][Math.max(0, o[3].indexOf(read(gm, o)))]; }, changed: gm => !!Store.d.opt[gm.id], reset(gm) { delete Store.d.opt[gm.id]; Store.save(); },
    lives(gm, s) { const f = LF[gm.id], n = f && kept(gm.id).lives; if (!n) return; if (f[0] === "each") s.p.forEach(p => { p.lives = n; }); else if (f[0] === "hearts") s.hp = s.max = n * 2; else s[f[0]] = n; },
  };
})();
