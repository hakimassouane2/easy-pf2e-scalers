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

    html.find("button.rollable").on("click", (event) => {
      this._handleRollButtonClick(event);
    });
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

    // Handle HP range click
    if (target.data("hp-min") !== undefined && target.data("hp-max") !== undefined) {
      const min = parseInt(target.data("hp-min"));
      const max = parseInt(target.data("hp-max"));
      const randomHP = Math.floor(Math.random() * (max - min + 1)) + min;
      
      if (token?.actor) {
        // First update max HP
        await token.actor.update({
          "system.attributes.hp.max": randomHP
        });
        // Then update current HP to match
        await token.actor.update({
          "system.attributes.hp.value": randomHP
        });
        ui.notifications.info(`Set ${token.actor.name}'s HP to ${randomHP}`);
      }
      return;
    }

    // Handle AC value click
    if (target.data("ac-value") !== undefined) {
      const acValue = parseInt(target.data("ac-value"));
      
      if (token?.actor) {
        try {
          // Update both the value and the base modifier
          const updateData = {
            "system.attributes.ac.value": acValue,
            "system.attributes.ac.modifiers": [{
              slug: "base",
              label: "Modifier",
              domains: ["all", "dex-based"],
              modifier: acValue - 10, // AC is base 10 + modifier
              type: "untyped",
              ability: null,
              adjustments: [],
              force: false,
              enabled: true,
              ignored: false,
              source: null,
              custom: false,
              damageType: null,
              damageCategory: null,
              critical: null,
              tags: [],
              hideIfDisabled: false,
              kind: "modifier",
              predicate: []
            }]
          };
          
          await token.actor.update(updateData);
          ui.notifications.info(`Set ${token.actor.name}'s AC to ${acValue}`);
        } catch (error) {
          ui.notifications.error(`Failed to update AC: ${error.message}`);
        }
      }
      return;
    }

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

      // Handle saving throw value click
      if (lowerCase.includes("saving throw")) {
        const saveValue = parseInt(formulaString.replace("1d20+", ""));
        new Dialog({
          title: "Choose Save Type",
          content: `<p>Which save type to update?</p>`,
          buttons: {
            fortitude: {
              label: "Fortitude",
              callback: () => updateSaveValue("fortitude", saveValue),
            },
            reflex: {
              label: "Reflex",
              callback: () => updateSaveValue("reflex", saveValue),
            },
            will: {
              label: "Will",
              callback: () => updateSaveValue("will", saveValue),
            },
          },
          default: "fortitude",
        }).render(true);

        async function updateSaveValue(type, value) {
          if (token?.actor) {
            try {
              await token.actor.update({
                [`system.saves.${type}.value`]: value,
                [`system.saves.${type}.base`]: value
              });
              ui.notifications.info(`Set ${token.actor.name}'s ${type} save to ${value}`);
            } catch (error) {
              ui.notifications.error(`Failed to update ${type} save: ${error.message}`);
            }
          }
        }
        return;
      }

      // Handle strike attack
      if (lowerCase.includes("strike attack")) {
        const token = canvas.tokens?.controlled[0];
        if (token?.actor) {
          const attackBonus = parseInt(formulaString.replace("1d20+", "")) || 0;
          
          console.log("Attack bonus:", attackBonus);
          
          // Check for existing Scaler Strike
          const existingAttack = token.actor.items.find(item => 
            item.type === "melee" && 
            (item.name === "Scaler Strike" || item.name === "Attaque Scale")
          );

          if (existingAttack) {
            // Update existing attack
            try {
              await existingAttack.update({
                "system.bonus.value": attackBonus
              });
              ui.notifications.info(`Updated ${existingAttack.name} to +${attackBonus} bonus for ${token.actor.name}`);
            } catch (error) {
              console.error("Error updating attack:", error);
              ui.notifications.error("Failed to update attack. Please try again.");
            }
          } else {
            // Create new attack
            const attackData = {
              name: game.i18n.localize("easy-pf2e-scalers.npcRoller.scaler-strike"),
              type: "melee",
              system: {
                description: {
                  value: "",
                  gm: ""
                },
                publication: {
                  title: "",
                  authors: "",
                  license: "OGL",
                  remaster: false
                },
                rules: [],
                slug: null,
                traits: {
                  otherTags: [],
                  value: []
                },
                damageRolls: {},
                bonus: {
                  value: attackBonus
                },
                attackEffects: {
                  value: []
                }
              },
              img: "systems/pf2e/icons/default-icons/melee.svg",
              flags: {}
            };

            try {
              await token.actor.createEmbeddedDocuments("Item", [attackData]);
              ui.notifications.info(`Added new ${attackData.name} with +${attackBonus} bonus to ${token.actor.name}`);
            } catch (error) {
              console.error("Error creating attack:", error);
              ui.notifications.error("Failed to create attack. Please try again.");
            }
          }
        }
        return;
      }

      // Handle other rolls
      if (lowerCase.includes("damage") && lowerCase === "strike damage") {
        const token = canvas.tokens?.controlled[0];
        if (token?.actor) {
          // Check for existing Scaler Strike
          const existingAttack = token.actor.items.find(item => 
            item.type === "melee" && 
            (item.name === "Scaler Strike" || item.name === "Attaque Scale")
          );

          if (existingAttack) {
            // Extract damage formula from the button
            const damageFormula = formulaString;
            try {
              // Overwrite the main damage entry
              await existingAttack.update({
                "system.damageRolls": {
                  "main": {
                    "damage": damageFormula,
                    "damageType": "untyped",
                    "category": null
                  }
                }
              });
              ui.notifications.info(`Updated ${existingAttack.name}'s damage to ${damageFormula}`);
            } catch (error) {
              console.error("Error updating attack damage:", error);
              ui.notifications.error("Failed to update attack damage. Please try again.");
            }
          }

          // Roll the damage
          roll = CONFIG.Dice.rolls.find((r) => r.name === "DamageRoll");
        } else {
          roll = Roll;
        }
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
          rollMode: game.settings.get("core", "rollMode"),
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

// Helper function to check if the target is off-guard from flanking
function isOffGuardFromFlanking(target, origin) {
  // Only creatures can be flanked and must be flankable
  if (!target?.type || target.type !== "creature" || !target.system?.attributes?.flanking?.flankable) {
    return false;
  }
  const flanking = target.system.attributes.flanking;
  // Simulate roll options and offGuardable logic
  const rollOptions = ["item:type:condition", "item:slug:off-guard"];
  // If offGuardable is a number, origin's level must be higher
  const offGuardable = typeof flanking.offGuardable === "number" ? origin.system.details.level.value > flanking.offGuardable : flanking.offGuardable;
  // Immunities check (simulate)
  const immunities = target.system.attributes.immunities || [];
  const immune = immunities.some(i => i.label === "off-guard");
  return offGuardable && !immune;
}

export { NpcRoller };
