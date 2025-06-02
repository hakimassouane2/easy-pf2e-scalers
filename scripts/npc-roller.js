import { MODULENAME } from "./module.js";
import { SCALE_APP_DATA } from "./npc-scale-data.js";

async function registerNpcRollerHandlebarsTemplates() {
  console.log(`${MODULENAME} | Registering handlebars templates`);
  await loadTemplates([
    "modules/easy-pf2e-scalers/templates/npc-roller/index.hbs",
    "modules/easy-pf2e-scalers/templates/npc-roller/table.hbs",
    "modules/easy-pf2e-scalers/templates/npc-roller/cell.hbs",
  ]);
  console.log(`${MODULENAME} | Templates registered`);

  // Register partials only if not already registered
  if (!Handlebars.partials.rollAppTable) {
    const table = await fetch(
      "modules/easy-pf2e-scalers/templates/npc-roller/table.hbs"
    ).then((r) => r.text());
    Handlebars.registerPartial("rollAppTable", table);
  }
  if (!Handlebars.partials.rollAppCell) {
    const cell = await fetch(
      "modules/easy-pf2e-scalers/templates/npc-roller/cell.hbs"
    ).then((r) => r.text());
    Handlebars.registerPartial("rollAppCell", cell);
  }
}

export async function setupNpcRoller() {
  console.log(`${MODULENAME} | Setting up NPC Roller`);

  // Register the hook
  Hooks.on("renderJournalDirectory", (app, html) => {
    console.log(`${MODULENAME} | Journal Directory render hook triggered`);
    addNpcRollerButton(html);
  });

  // Also try to add the button immediately if the Journal Directory is already open
  if (ui.journal) {
    console.log(
      `${MODULENAME} | Journal Directory already open, adding button immediately`
    );
    addNpcRollerButton(ui.journal.element);
  }

  await registerNpcRollerHandlebarsTemplates();
}

function addNpcRollerButton(html) {
  console.log(`${MODULENAME} | Attempting to add NPC Roller button`);

  // Remove any existing buttons first to prevent duplicates
  html.find(".npc-roller-button").remove();
  html.find(".npc-roller-create-entry").remove();

  // Create the button using Foundry's standard style
  const button = $(
    `<button type="button" class="create-entry npc-roller-create-entry"><i class="fa fa-dice"></i> ${game.i18n.localize(
      `${MODULENAME}.npcRoller.button-label`
    )}</button>`
  );

  // Add click handler
  button.on("click", () => {
    console.log(`${MODULENAME} | NPC Roller button clicked`);
    new NpcRoller().render(true);
  });

  // Find the footer
  const footer = html.find(".directory-footer.action-buttons");
  console.log(`${MODULENAME} | Footer found:`, footer.length > 0);

  if (footer.length > 0) {
    footer.append(button);
    console.log(`${MODULENAME} | Button added to footer`);
  } else {
    // Try to find or create the footer
    let footer = html.find(".directory-footer");
    if (footer.length === 0) {
      footer = $('<div class="directory-footer"></div>');
      html.find(".directory-list").append(footer);
    }

    let actionButtons = footer.find(".action-buttons");
    if (actionButtons.length === 0) {
      actionButtons = $('<div class="action-buttons"></div>');
      footer.append(actionButtons);
    }
    ``;

    actionButtons.append(button);
    console.log(`${MODULENAME} | Button added to created footer`);
  }
}

class NpcRoller extends Application {
  constructor(options = {}) {
    super(options);
    this.selectedCategory = options.selectedCategory || "strikeAttack";
    Hooks.on("controlToken", this._onControlToken.bind(this));
  }

  static get defaultOptions() {
    const options = super.defaultOptions;
    return {
      ...options,
      title: "NPC Roller",
      template: "modules/easy-pf2e-scalers/templates/npc-roller/index.hbs",
      width: 900,
      height: "auto",
      resizable: true,
    };
  }

  getCategories() {
    return [
      {
        key: "strikeAttack",
        label: "easy-pf2e-scalers.npcRoller.nav-labels.strike",
      },
      {
        key: "strikeDamage",
        label: "easy-pf2e-scalers.npcRoller.nav-labels.damage",
      },
      { key: "armorClass", label: "easy-pf2e-scalers.npcRoller.nav-labels.ac" },
      {
        key: "savingThrow",
        label: "easy-pf2e-scalers.npcRoller.nav-labels.save",
      },
      { key: "hitPoints", label: "easy-pf2e-scalers.npcRoller.nav-labels.hp" },
      { key: "spell", label: "easy-pf2e-scalers.npcRoller.nav-labels.spell" },
      {
        key: "difficultyClass",
        label: "easy-pf2e-scalers.npcRoller.nav-labels.dc",
      },
      {
        key: "areaDamage",
        label: "easy-pf2e-scalers.npcRoller.nav-labels.areaDamage",
      },
      {
        key: "perception",
        label: "easy-pf2e-scalers.npcRoller.nav-labels.perception",
      },
      {
        key: "abilityScore",
        label: "easy-pf2e-scalers.npcRoller.nav-labels.abilityScore",
      },
      { key: "skill", label: "easy-pf2e-scalers.npcRoller.nav-labels.skill" },
    ];
  }

  getFormulaBases() {
    return {
      strikeAttack: "1d20+",
      strikeDamage: "",
      armorClass: "",
      savingThrow: "1d20+",
      hitPoints: "",
      spell: "1d20+",
      difficultyClass: "",
      areaDamage: "",
      perception: "1d20+",
      abilityScore: "1d20+",
      skill: "1d20+",
    };
  }

  getRollNames() {
    return {
      strikeAttack: "Strike Attack",
      strikeDamage: "Strike Damage",
      armorClass: "Armor Class",
      savingThrow: "Saving Throw",
      hitPoints: "Hit Points",
      spell: "Spell Attack",
      difficultyClass: "DC",
      areaDamage: "Area Damage",
      perception: "Perception",
      abilityScore: "Ability Roll",
      skill: "Skill Roll",
    };
  }

  getData(options) {
    const data = super.getData(options);
    data.categories = this.getCategories();
    data.selectedCategory = this.selectedCategory;
    data.formulaBases = this.getFormulaBases();
    data.rollNames = this.getRollNames();
    data["data"] = {
      levels: foundry.utils.deepClone(SCALE_APP_DATA),
    };
    data["data"]["selected"] = canvas.tokens?.controlled.map(
      (token) => token.actor?.system["details"].level.value
    );
    return data;
  }

  activateListeners(html) {
    super.activateListeners(html);
    html.find(".roll-app-nav button").on("click", (event) => {
      const category = $(event.currentTarget).data("category");
      this.selectedCategory = category;
      this.render();
    });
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

      // Handle DC test
      if (lowerCase.includes("dc")) {
        const dcValue = formulaString.replace("1d20+", "");
        // Prompt for save type
        new Dialog({
          title: "Choose Save Type",
          content: `<p>Which save type?</p>`,
          buttons: {
            fortitude: {
              label: "Fortitude",
              callback: () => sendCheckMessage("fortitude", dcValue),
            },
            reflex: {
              label: "Reflex",
              callback: () => sendCheckMessage("reflex", dcValue),
            },
            will: {
              label: "Will",
              callback: () => sendCheckMessage("will", dcValue),
            },
          },
          default: "fortitude",
        }).render(true);
        function sendCheckMessage(type, dc) {
          const message = {
            speaker: ChatMessage.getSpeaker({ token: token?.document }),
            content: `@Check[type:${type}|dc:${dc}|basic]`,
            whisper: ChatMessage.getWhisperRecipients("GM").map((u) => u.id),
          };
          ChatMessage.create(message);
        }
        return;
      }

      // Handle strike attack
      if (lowerCase.includes("strike attack")) {
        const targetToken = canvas.tokens?.placeables.find((t) => t.isTargeted);
        if (targetToken) {
          const targetActor = targetToken.actor;
          if (targetActor) {
            const ac = targetActor.system.attributes.ac.value;
            const options = {
              type: "attack-roll",
              identifier: "strike-attack",
              action: "strike",
              damaging: true,
              target: {
                actor: targetActor,
                token: targetToken,
                ac,
              },
              showBreakdown: true,
            };
            // Use StrikeAttackRoll if available, otherwise CheckRoll
            const rollClass =
              CONFIG.PF2E?.Roll?.StrikeAttackRoll ??
              CONFIG.PF2E?.Roll?.CheckRoll;
            const roll = new rollClass(formulaString, {}, options);
            await roll.toMessage({
              speaker: ChatMessage.getSpeaker({ token: token?.document }),
              flavor: rollName,
              rollMode: secret
                ? CONST.DICE_ROLL_MODES.PRIVATE
                : game.settings.get("core", "rollMode"),
              create: true,
            });
            return;
          }
        }
      }

      // Handle other rolls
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

export { NpcRoller };
