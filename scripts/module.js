import { setupNpcRoller } from "./npc-roller.js";

Hooks.once("init", async function () {});

Hooks.once("ready", async function () {
  setupNpcRoller();
});
