import { SCALE_APP_DATA } from "./npc-scale-data.js";

async function registerNpcRollerHandlebarsTemplates() {
  if (foundry.utils.isNewerVersion(game.version, 13)) {
    // @ts-expect-error
    await foundry.applications.handlebars.loadTemplates([
      `modules/easy-pf2e-scalers/templates/npc-roller/index.hbs`,
      `modules/easy-pf2e-scalers/templates/npc-roller/table.hbs`,
      `modules/easy-pf2e-scalers/templates/npc-roller/cell.hbs`,
    ]);
  } else {
    // v12 remove later
    await loadTemplates([
      "modules/easy-pf2e-scalers/templates/npc-roller/index.hbs",
      "modules/easy-pf2e-scalers/templates/npc-roller/table.hbs",
      "modules/easy-pf2e-scalers/templates/npc-roller/cell.hbs",
    ]);
  }
}

export async function setupNpcRoller() {
  Hooks.on("renderJournalDirectory", enableNpcRollerButton);

  await registerNpcRollerHandlebarsTemplates();
}

function enableNpcRollerButton(_app, html) {
  if (foundry.utils.isNewerVersion(game.version, 13)) {
    // Create the button element
    const button = document.createElement("button");
    button.innerHTML = `<i class="fa fa-dice"></i> ${game.i18n.localize(
      `${MODULENAME}.npcRoller.button-label`
    )}`;
    button.addEventListener("click", () => {
      new NpcRoller().render(true); // Handle button click
    });

    // Locate the footer using querySelector
    // @ts-expect-error
    const footer = html.querySelector(".directory-footer.action-buttons");
    if (footer) {
      footer.appendChild(button); // Append the button to the footer
    } else {
      console.warn("enableNpcRollerButton: Footer element not found.");
    }
  } else {
    // v12 remove later
    const button = $(`<button><i class="fa fa-dice"></i> NPC Roller</button>`);

    button.on("click", () => {
      new NpcRoller().render(true);
    });

    const footer = html.find(".directory-footer.action-buttons");

    if (footer.length > 0) {
      footer.append(button);
    }
  }
}

class NpcRoller extends Application {
  constructor(options) {
    super(options);

    Hooks.on("controlToken", this._onControlToken.bind(this));
  }

  static get defaultOptions() {
    const options = super.defaultOptions;

    return {
      ...options,
      title: "NPC Roller",
      template: `../templates/index.hbs`,
      tabs: [
        {
          navSelector: `.roll-app-nav`,
          contentSelector: `.roll-app-body`,
          initial: `.roll-app-attacks`,
        },
      ],
      width: 800,
      height: "auto",
      resizable: true,
    };
  }

  getData(options) {
    const data = super.getData(options);

    data["data"] = {
      levels: fu.deepClone(SCALE_APP_DATA),
    };

    data["data"]["selected"] = canvas.tokens?.controlled.map(
      (token) => token.actor?.system["details"].level.value
    );

    return data;
  }

  activateListeners(html) {
    super.activateListeners(html);

    html
      .find("button.rollable")
      .on("click", this._handleRollButtonClick.bind(this));
  }

  _onControlToken() {
    setTimeout(this.render.bind(this), 0);
  }

  async _handleRollButtonClick(event) {
    const target = $(event.target);
    const rollName = target.data("rollname");
    const token = canvas.tokens?.controlled[0];
    const formula = target.data("formula");
    const secret = game?.keyboard?.isModifierActive(
      KeyboardManager.MODIFIER_KEYS.CONTROL
    );

    if (formula) {
      let roll;
      const formulaString = formula.toString();
      const lowerCase = rollName.toLowerCase();
      if (lowerCase.includes("damage")) {
        roll = CONFIG.Dice.rolls.find((r) => r.name === "DamageRoll");
      } else {
        roll = Roll;
      }
      // @ts-ignore
      await new roll(formulaString).toMessage(
        {
          speaker: ChatMessage.getSpeaker({ token: token?.document }),
          flavor: rollName,
          whisper: ChatMessage.getWhisperRecipients("GM").map((u) => u.id),
        },
        {
          rollMode: secret
            ? CONST.DICE_ROLL_MODES.PRIVATE
            : game.settings.get("core", "rollMode"),
          create: true,
        }
      );
    }
  }

  close() {
    Hooks.off("controlToken", this._onControlToken.bind(this));

    return super.close();
  }
}
