"use strict";
// Every game and the files it is made of, in the order the televisions stand on the wall.
// In the installed app each line is one download. Files in more than one line come with both.
const PARTS = [["kart", "kart"], ["mind", "frogs_paint mind_levels mind_rules mind_art mind"], ["frogs", "frogs_paint frogs_cast frogs_map frogs"], ["nebula", "nebula_art nebula_kit nebula"], ["blocks", "blocks"], ["snake", "snake"], ["bricks", "bricks"], ["robo", "robo"], ["dust", "dust"], ["jelly", "jelly"], ["duck", "duck"], ["rocks", "rocks"], ["puddle", "bros_levels bros_rules bros_routes bros_art puddle"], ["sunset", "sunset"], ["bubble", "bubble"], ["tanks", "tanks"], ["rover", "rover"], ["jungle", "bramble_art bramble_kit jungle"], ["bramble", "bramble_art bramble_kit bramble"], ["moonfrog", "bramble_art moonfrog"], ["deep", "bramble_art deep"], ["coop", "bramble_art coop"], ["bomb", "buddies_foes bomb"],
  ...("pinball fishing mole crate golf towers dungeon pong lander chopper umbrella bugs trails sky ski ladder gallery hills eggs bop beat copycat mines double gems slime four flip pipes grotto hop feather snip stack sheep drill pop paper roly sports").split(" ").map(id => [id, id])];
const Parts = {
  loaded: new Set(), cupboard: {}, at: id => { const i = PARTS.findIndex(p => p[0] === id); return i < 0 ? 999 : i; }, src: f => `games/${f}.js?v=${window.BITCADE_VERSION}`,
  files: id => (PARTS.find(p => p[0] === id)?.[1] || "").split(" ").filter(Boolean), tidy() { GAMES.sort((a, b) => Parts.at(a.id) - Parts.at(b.id)); },
  // Switch a game on while the arcade is running, and off again
  async add(id) { if (GAMES.some(g => g.id === id)) return; if (Parts.cupboard[id]) { GAMES.push(Parts.cupboard[id]); delete Parts.cupboard[id]; } else for (const f of Parts.files(id)) if (!Parts.loaded.has(f)) await new Promise((yes, no) => { const s = document.createElement("script"); s.src = Parts.src(f); s.onload = yes; s.onerror = () => no(new Error("missing " + f)); document.body.append(s); Parts.loaded.add(f); }); Parts.tidy(); },
  drop(id) { const i = GAMES.findIndex(g => g.id === id); if (i >= 0) Parts.cupboard[id] = GAMES.splice(i, 1)[0]; }
};
{ const have = window.BitcadeHost?.games?.have, now = PARTS.filter(p => !have || have.includes(p[0])).flatMap(p => p[1].split(" ")); // no library: everything is here
  for (const f of ["options", "demo", "buddies_art", ...now]) if (!Parts.loaded.has(f)) { Parts.loaded.add(f); document.write(`<script src="${Parts.src(f)}"></` + "script>"); } }
