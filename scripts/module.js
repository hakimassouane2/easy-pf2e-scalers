const { setupNpcRoller } = require("./npc-roller");

Hooks.once("init", async function () { });

Hooks.once("ready", async function () {
  setupNpcRoller();
});


