"use strict";
// Front views, typed as left halves, 10 by 16.
const FACES = {
cat: ["..kk......", ".kook.....", ".kpookkkkk", ".kpoooooss", "kooooooooo", "kohooooooo", "koowwkoooo", "koowkkoooo", "koowkkoooo", "ksoooowwwn", "koooowwwwk", "ksooowkwwk", ".kOoowwkkw", ".kOOoooooo", "..kkOOOOOO", "....kkkkkk"],
robo: [".........k", "........kl", ".........k", "..kkkkkkkk", ".khwwwwwww", ".kwkkkkkkk", "kkwknnnnnn", "gkwknllnnn", "gkwknllnnn", "gkwknllnnn", "gkwknnlnnn", "kkwknnnlll", ".kwkkkkkkk", ".kgwwwwwww", "..kggggggg", "...kkkkkkk"],
duck: [".......kk.", "......kyyk", "....kkkyyy", "...khhyyyy", "..khhyyyyy", "..kmmmmmmm", "..kyywwkyy", "..kyywkkyy", "..kyywkkyy", "..kyyyyyoo", "..kyyykooo", "..kYyykooo", "..kYYyykkk", "...kYYyyyy", "....kkYYYY", "......kkkk"],
octo: ["......kkkk", "....kkhhpp", "...khhpppp", "..khhppspp", "..khpppspp", ".khppppppp", ".kppwwkppp", ".kppwkkppp", ".kppwkkppp", ".kpspppppp", ".kpppppkkk", ".kPpppppkn", "..kPppppkk", "..kPPppppp", "...kkPPPPP", ".....kkkkk"],
frog: ["..kkkk....", ".kgwwgk...", "kgwwkkgk..", "kgwwkkgkkk", "kggwwggggg", "khgggggggg", "khggggggdg", "kggggggggg", "kgkggggggg", "kggkkggggg", "kggggkkkkk", "kGggggnnnn", "kGgggggggg", ".kGGgggggg", "..kkGGGGGG", "....kkkkkk"],
bunny: ["...kkk....", "..kwpwk...", "..kwpwk...", "..kwpwk...", "..kwpwkkkk", "..kwwwwwww", ".kwwwwwwww", "kwwwwkwwww", "kwwwkkwwww", "kwwwkkwwww", "kwppwwwwwn", "kwppwwwwwk", "kgwwwwkwwk", ".kgwwwwkkt", "..kkgggggg", "....kkkkkk"],
};
const FACE_INK = { cat: { w: "fff8e8", n: "e83868" }, robo: { n: "152848" }, duck: { w: "ffffff", o: "f08020", O: "b04810" }, octo: { w: "ffffff", n: "701848" }, frog: { w: "ffffff", n: "d84860" }, bunny: { p: "f898b8", n: "e83868", t: "ffffff" } };
