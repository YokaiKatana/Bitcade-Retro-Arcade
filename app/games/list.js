"use strict";
// Every game file, in the order the cabinets stand in the room.
for (const n of ("options kart nebula_art nebula_kit nebula blocks snake bricks robo dust jelly duck rocks puddle sunset bubble tanks rover bramble_art bramble moonfrog " +
  "demo buddies_art buddies_foes bomb pinball fishing mole claw crate golf towers scrap dungeon arcade1 arcade2 table1 table2").split(" ")) document.write(`<script src="games/${n}.js?v=${window.BITCADE_VERSION}"></` + "script>");
