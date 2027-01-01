"use strict";
// STAR CATCHER: a tiny but complete Mega Bit Arcade game. Copy it, rename it, make it yours.
{
  // Sprites are typed as rows of letters. "." is see-through, every other letter is a colour in the list after it.
  const ART = sheet({ k: "#181020", g: "#58c838", G: "#288028", w: "#ffffff", y: "#f8d838", o: "#d08818", r: "#e83848" }, {
    net: "gggggggggggggggggggg gwwwwwwwwwwwwwwwwwwG .gGGGGGGGGGGGGGGGGG. ..gGgGgGgGgGgGgGgG.. ...gGgGgGgGgGgGgG...",
    star: "...k... ..kyk.. kkkyykk kyyyyok .kyyok. .kyoyk. kyk.kyk", bomb: "...kk.. ..kr... .kkkk.. kkwkkk. kkkkkk. kkkkkk. .kkkk.." });
  // The scenery is drawn once and kept
  const SKY = bake(W, H, q => { ["#141038", "#1c1848", "#28205c", "#382870"].forEach((c, i) => rect(q, c, 0, i * 45, W, 45)); for (let i = 0; i < 70; i++) rect(q, "#8078b0", hash(i) * W, 14 + hash(i + 99) * 140, 1, 1); });
  game({
    id: "sample", name: "STAR CATCHER", short: "STARS", bits: 16, demo: true, blurb: "CATCH THE STARS, DODGE THE BOMBS", tint: ["#6048b0", "#382878", "#c0a8f8"], skip: 300,
    how: ["LEFT RIGHT  MOVE", "BUTTON  DASH", "", "CATCH THE STARS", "MIND THE BOMBS"],
    tune: { bpm: 120, root: 60, ch: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], bass: "r...o...r...5...", arp: "0.1.2.1.0.1.2.1.", lv: "bell", bv: "round", lead: ["7---4---9---7---", "5---9---c-------", "b---7---e---b---", "c---7---4-------"], kit: { k: "x.......x.......", s: "....x.......x...", h: "..x...x...x...x." } },
    snd: { grab: [[880, 0, 0.05, 0.13, 0], [1320, 0, 0.12, 0.13, 0.05]], ouch: [["n", 1500, 200, 0.3, 0.3, 0], [200, 60, 0.3, 0.2, 0]] },
    make() {
      const S = { score: 0, over: false, t: 0, lives: 3, level: 1, x: 160, dash: 0, things: [], fx: new Bits() };
      S.update = c => {                                   // called 60 times a second
        S.t++; S.fx.update(); if (S.dash) S.dash--; if (c.hit.a && !S.dash) S.dash = 24;
        S.x = clamp(S.x + (c.ax || c.right - c.left) * (S.dash > 12 ? 6 : 2.6), 12, W - 12);
        S.level = 1 + Math.floor(S.t / 1200); if (S.t % Math.max(16, 50 - S.level * 4) === 0) S.things.push({ x: 12 + rnd(W - 24), y: 8, bomb: rnd(1) < 0.2 + S.level * 0.03, v: 1 + S.level * 0.15 + rnd(0.6) });
        for (const q of S.things) { q.y += q.v; if (q.y > 158 && q.y < 168 && Math.abs(q.x - S.x) < 13) { q.gone = true; if (q.bomb) { S.lives--; Snd.fx("ouch"); S.fx.burst(q.x, q.y, ["#ffffff", "#f88020"], 24, 3); if (S.lives <= 0) S.over = true; } else { S.score += 10 * S.level; Snd.fx("grab"); S.fx.word(q.x, q.y - 8, 10 * S.level); } } }
        S.things = S.things.filter(q => !q.gone && q.y < H + 8);
      };
      S.draw = g => {                                     // draw everything, back to front, on a 320 x 180 screen
        g.drawImage(SKY, 0, 0); for (const q of S.things) cput(g, q.bomb ? ART.bomb : ART.star, q.x, q.y); cput(g, ART.net, S.x, 166); S.fx.draw(g);
        rect(g, INK, 0, 0, W, 12); text(g, "SCORE " + S.score, 4, 3); mid(g, "LEVEL " + S.level, 3, "#fff068", "#f8a020"); right(g, "LIVES " + S.lives, 316, 3, "#c8ff80", "#60b818");
      };
      S.bot = () => {                                     // a robot player: it plays on the telly wall and in the tests
        const c = idle(), want = S.things.filter(q => !q.bomb).sort((a, b) => b.y - a.y)[0], to = want ? want.x : 160; c.right = to > S.x + 4; c.left = to < S.x - 4; return c;
      };
      return S;
    },
  });
}
