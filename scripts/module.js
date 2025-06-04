export const MODULENAME = "easy-pf2e-scalers";

import { NpcRoller, setupNpcRoller } from "./npc-roller.js";

// Register the hook as early as possible
Hooks.on("renderJournalDirectory", (app, html) => {
  console.log(`${MODULENAME} | Journal Directory rendered`);
  console.log(
    `${MODULENAME} | Footer element:`,
    html.find(".directory-footer.action-buttons").length
  );
});

function registerHandlebarsHelpers() {
  Handlebars.registerHelper("xdy_includes", function (array, value, options) {
    if (array && array.includes(value)) {
      return options.fn(this);
    } else {
      return options.inverse(this);
    }
  });
  Handlebars.registerHelper("xdy_ifeq", function (v1, v2, options) {
    if (v1 === v2) return options.fn(this);
    else return options.inverse();
  });
  Handlebars.registerHelper("xdy_ifne", function (v1, v2, options) {
    if (v1 !== v2) return options.fn(this);
    else return options.inverse();
  });
  Handlebars.registerHelper("xdy_isNaN", function (context, options) {
    if (isNaN(context) && !(typeof context === "string")) {
      return options.fn(this);
    } else {
      return options.inverse(this);
    }
  });
  Handlebars.registerHelper("xdy_undefined", function () {
    return undefined;
  });
  Handlebars.registerHelper("xdy_hasKey", function (context, key) {
    if (!Array.isArray(context)) return false;
    for (const prop of context) {
      if (Object.getOwnPropertyDescriptor(prop, key)) {
        return true;
      }
    }
    return false;
  });
}

Hooks.once("init", async function () {
  // Register any module settings here if needed
  console.log(`${MODULENAME} | Initializing`);
  registerHandlebarsHelpers();
});

Hooks.once("ready", async function () {
  console.log(`${MODULENAME} | Ready`);
  try {
    await setupNpcRoller();
    console.log(`${MODULENAME} | NPC Roller setup complete`);

    // Force a re-render of the Journal Directory
    const journalApp = Object.values(ui.windows).find(
      (app) => app instanceof JournalDirectory
    );
    if (journalApp) {
      console.log(`${MODULENAME} | Re-rendering Journal Directory`);
      journalApp.render(true);
    }
  } catch (error) {
    console.error(`${MODULENAME} | Error setting up NPC Roller:`, error);
  }
});

// Debug hook to verify the Journal Directory render
Hooks.on("renderJournalDirectory", (app, html) => {
  console.log(`${MODULENAME} | Journal Directory rendered`);
  console.log(
    `${MODULENAME} | Footer element:`,
    html.find(".directory-footer.action-buttons").length
  );
});

Hooks.on("renderActorSheet", (app, html, data) => {
  // Only add to Pathfinder 2e actors
  if (!game.system.id.includes("pf2e")) return;
  // Avoid duplicate buttons
  if (html.find(".npc-roller-actor-btn").length) return;

  // Find the adjustments container (where elite/weak buttons are)
  const adjustments = html.find("div.adjustments");
  if (adjustments.length > 0) {
    // Create the button
    const button = $(`
      <button type="button" class="npc-roller-button npc-roller-actor-btn" title="NPC Roller">
        <i class="fa fa-dice"></i>
      </button>
    `);
    // Add click handler
    button.on("click", () => {
      new NpcRoller().render(true);
    });
    // Insert before the elite button
    adjustments.find("a.elite").before(button);
  }
});

// Add NPC Roller button to the token HUD
Hooks.on("renderTokenHUD", (hud, html, tokenData) => {
  // Create the button
  const npcRollerBtn = $(`
    <div class="control-icon npc-roller-hud-btn" title="NPC Roller">
      <i class="fa fa-dice"></i>
    </div>
  `);

  // Add click handler
  npcRollerBtn.on("click", () => {
    new NpcRoller().render(true);
  });

  // Add the button to the left of the gear/settings button
  html.find('.control-icon[data-action="config"]')
    .before(npcRollerBtn);
});
