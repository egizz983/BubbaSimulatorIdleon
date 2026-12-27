import { BUBBA_UPG, SPELUNKY } from "../data/tables.js";

export const getLOG = (e) => Math.log(Math.max(e, 1)) / 2.30259;
export const log2 = (e) => Math.log(Math.max(e, 1)) / Math.log(2);

export const EXTERNAL = {
  fishPow: { label: "Poppy's fish POW", used: "meat rate, through the Crossover upgrade" },
  eventShop58: { label: "Event shop item 58", used: "meat rate and upgrade cost" },
  petArenaCruc10: { label: "Pet arena crucible bonus 10", used: "meat rate" },
  sushiRoG39: { label: "Sushi RoG bonus 39", used: "meat rate" },
  jellyRoG58: { label: "Jelly RoG bonus 58", used: "meat rate" },
  oreMunch4_2: { label: "Ore Muncher: Molt Melt with Grilled Onions", used: "meat rate" },
  vault65: { label: "Vault upgrade 65", used: "meat rate" },
  fountain2_18: { label: "Fountain bonus 2/18", used: "meat rate" },
  minehead5: { label: "Minehead bonus 5", used: "upgrade cost" },
  menagerieAoE: { label: "Menagerie reach", used: "upgrade cost" },
  menagerieBoost20: { label: "Menagerie boost 20", used: "upgrade cost" },
  companion51: { label: "Companion 51", used: "Bubba's bonuses" },
  killsLeft50: { label: "Bubba unlocked", used: "whether Bubba is open" },
};

const num = (v) => Number(v) || 0;

export function createBubba(bubba, ext = {}, rng = Math.random) {
  const B = bubba;
  const x = (k) => (ext[k] == null ? 0 : num(ext[k]));

  const missingExternal = () => Object.keys(EXTERNAL).filter((k) => ext[k] == null);

  function totalUpgTypesAvailable() {
    let n = 0;
    while (n < 28 && num(B[0][4]) >= stuff("MeatProdREQ", n)) n++;
    return n;
  }

  function stuff(e, t = 0, i = 0) {
    switch (e) {
      case "HappinessRank":
        return Math.min(4, getLOG(Math.pow(Math.max(1, num(B[0][1]) / 30 + 1), 1.5)));
      case "HappinessBonus":
        return 1 + (10 * (log2(num(B[0][1])) + 25 * getLOG(num(B[0][1])) + Math.pow(num(B[0][1]), 0.75))) / 100;
      case "MeatsliceRate":
        return (
          (stuff("TotUpgBonus", 0) + (stuff("TotUpgBonus", 7) + stuff("TotUpgBonus", 23))) *
          (1 +
            (stuff("TotUpgBonus", 2) +
              (stuff("TotUpgBonus", 11) + (stuff("TotUpgBonus", 19) + stuff("TotUpgBonus", 24) * getLOG(x("fishPow"))))) /
              100) *
          stuff("HappinessBonus") *
          (1 + 2 * x("eventShop58")) *
          stuff("Dice_Multi") *
          stuff("SmokeMeat_Multi") *
          (1 + stuff("CharismaBonus", 0) / 100) *
          (1 + 2 * x("petArenaCruc10")) *
          (1 + x("sushiRoG39") / 100) *
          (1 + x("jellyRoG58") / 100) *
          (1 + x("oreMunch4_2") / 100) *
          (1 + (stuff("MegafleshOwned", 0) * stuff("TotalQTYofLVs")) / 100) *
          (1 + stuff("GiftPassiveBonus", 0, 999) / 100) *
          stuff("SpareCoins_Multi") *
          (1 + x("vault65") / 100) *
          (1 + x("fountain2_18") / 100)
        );
      case "TotalUpgTypesAvailable":
        return totalUpgTypesAvailable();
      case "TotalQTYofLVs": {
        let s = 0;
        for (let k = 0; k < 28; k++) s += num(B[1][k]) + num(B[2][k]);
        return Math.round(s);
      }
      case "MeatProdREQ":
        return 0 == t ? 0 : 50 * Math.pow(2.8 + t / 3.55, t - Math.min(1, Math.floor(t / 4)));
      case "UpgCost": {
        const u = BUBBA_UPG[t | 0];
        const cheapener = t < x("menagerieAoE") ? 1 / (1 + x("menagerieBoost20") / 100) : 1;
        return (
          (1 / (1 + x("minehead5") / 100)) *
          (1 / (1 + stuff("TotUpgBonus", 4) / 100)) *
          (1 / (1 + stuff("TotUpgBonus", 18) / 100)) *
          (1 / (1 + x("eventShop58"))) *
          cheapener *
          (1 / (1 + stuff("TotUpgBonus", 26) / 100)) *
          (1 / (1 + stuff("CharismaBonus", 1) / 100)) *
          (Math.pow(t + 1, 2) * num(B[1][t | 0]) + Math.pow(2.4 + t / 3.65, t) * Math.pow(u.costBase, num(B[1][t | 0]))) *
          u.costScale
        );
      }
      case "Xupg":
        return 299 - 47.5 * Math.min(6, totalUpgTypesAvailable() - 1 - 7 * Math.floor(t / 7)) + 95 * (t - 7 * Math.floor(t / 7));
      case "Yupg":
        return 212 - 36 * Math.floor(Math.max(0, totalUpgTypesAvailable() - 1) / 7) + 72 * Math.floor(t / 7);
      case "RealLV":
        return Math.round(num(B[1][t | 0]) + num(B[2][t | 0]));
      case "DoubleLVchancePCT":
        return stuff("GiftPassiveBonus", 5, 999) + stuff("CharismaBonus", 4);
      case "DailyPetting":
        return Math.ceil(log2(stuff("RealLV", 1)) + Math.min(stuff("RealLV", 1), 3));
      case "DailyPet_HappinessQTY":
        return (
          stuff("TotUpgBonus", 1) *
          (1 + (stuff("TotUpgBonus", 20) + (stuff("CharismaBonus", 2) + stuff("GiftPassiveBonus", 1, 999))) / 100)
        );
      case "DailyPet_HappinessFromUpg": {
        const b5 = stuff("TotUpgBonus", 5);
        return (
          (Math.min(1, b5) + (b5 / (b5 + 200)) * 2) *
          (1 + (stuff("TotUpgBonus", 20) + (stuff("CharismaBonus", 2) + stuff("GiftPassiveBonus", 1, 999))) / 100)
        );
      }
      case "HappinessLoss":
        return Math.max(1, num(B[0][1]) / 13);
      case "CharismaTraitSPD":
        return (1 + stuff("TotUpgBonus", 6) / 100) * (1 + stuff("GiftPassiveBonus", 2, 999) / 100);
      case "CharismaTraitREQ": {
        let tot = 0;
        for (let k = 0; k < 6; k++) tot = Math.round(tot + num(B[3][k]));
        return 20 * (1 + tot / 20) * Math.pow(1.03, tot);
      }
      case "CharismaBonus": {
        const base = num(B[3][t | 0]) * num(SPELUNKY[37][t | 0]) * (1 + stuff("TotUpgBonus", 13) / 100);
        return Math.round(t + 1) == B[0][15] ? 3 * base : base;
      }
      case "DoWeNeedToSelectGift":
        return (1 <= stuff("GiftSelectionOptions") && 0 == B[0][2]) ||
          (2 <= stuff("GiftSelectionOptions") && 1 == stuff("MegafleshOwned", 2) && 0 == B[0][3])
          ? 1
          : 0;
      case "GiftSelectionOptions":
        return Math.min(6, Math.round(stuff("TotUpgBonus", 9)));
      case "GiftPassiveBonus":
        return 999 == i && B[0][2] != Math.round(t + 1) && B[0][3] != Math.round(t + 1)
          ? 0
          : num(SPELUNKY[41][t | 0]) * Math.min(5, 1 + stuff("TotUpgBonus", 17) / 100);
      case "Dice_Result":
        return Math.max(
          1,
          Math.min(
            stuff("Dice_MaxSides"),
            Math.ceil(
              stuff("Dice_MaxSides") *
                Math.pow(rng(), Math.max(0.5, 1.4 - (stuff("Dice_Luck") / (stuff("Dice_Luck") + 200)) * 0.9)),
            ),
          ),
        );
      case "Dice_Rolled":
        return Math.round(Math.min(8, Math.max(1, 1 + (stuff("TotUpgBonus", 14) + stuff("MegafleshOwned", 4)))));
      case "Dice_MaxSides":
        return Math.round(Math.min(20, 6 + stuff("TotUpgBonus", 16) + 5 * stuff("MegafleshOwned", 4)));
      case "Dice_Luck":
        return stuff("CharismaBonus", 3) + (stuff("TotUpgBonus", 22) + stuff("GiftPassiveBonus", 3, 999));
      case "Dice_Multi": {
        const faces = i === 99 && Array.isArray(t) ? t : B[4];
        let d = 0;
        for (let k = 0; k < 8; k++) {
          const f = num(faces[k]);
          if (0 < f) d = Math.max(1, d) * (Math.min(f, 6) + Math.max(f - 6, 0) / 2.5);
        }
        return 1 + d / 100;
      }
      case "SmokeMeat_Multi": {
        let m = 1;
        for (let k = 0; k < 5; k++) if (0 < num(B[5][k])) m *= 1 + (num(B[5][k]) * num(SPELUNKY[34][k])) / 100;
        return m;
      }
      case "SmokeMeat_QTYproduced":
        return (
          (1 + Math.floor(rng() + stuff("SmokeMeat_2xChancePCT") / 100)) *
          (1 + 9 * Math.min(1, Math.floor(rng() + stuff("SmokeMeat_10xChancePCT") / 100)))
        );
      case "SmokeMeat_2xChancePCT":
        return stuff("TotUpgBonus", 25);
      case "SmokeMeat_10xChancePCT":
        return stuff("GiftPassiveBonus", 4, 999);
      case "SpareCoins_Multi":
        return 1 + (num(B[0][9]) + (5 * num(B[0][10]) + (25 * num(B[0][11]) + 100 * num(B[0][12])))) / 100;
      case "SpareCoins_FindChance":
        return stuff("TotUpgBonus", 21) / 100;
      case "SpareCoins_QTYfound":
        return Math.floor(1 + ((stuff("TotUpgBonus", 27) + stuff("CharismaBonus", 5)) / 100 + rng()));
      case "SpareCoins_FoundOne": {
        const m = 1 + stuff("MegafleshOwned", 10);
        if (rng() < 0.001 * m) B[0][12] = num(B[0][12]) + stuff("SpareCoins_QTYfound");
        else if (rng() < 0.02 * m) B[0][11] = num(B[0][11]) + stuff("SpareCoins_QTYfound");
        else if (rng() < 0.25 * m) B[0][10] = num(B[0][10]) + stuff("SpareCoins_QTYfound");
        else B[0][9] = num(B[0][9]) + stuff("SpareCoins_QTYfound");
        return 0;
      }
      case "BubbaRoG_Bonuses": {
        const all =
          20 * stuff("MegafleshOwned", 1) +
          (20 * stuff("MegafleshOwned", 3) +
            (20 * stuff("MegafleshOwned", 6) + (20 * stuff("MegafleshOwned", 9) + 20 * stuff("MegafleshOwned", 11))));
        return Math.max(
          0,
          (1 + all / 100) * (1 + x("companion51")) * num(SPELUNKY[33][Math.round(t)]) * Math.ceil((num(B[1][3]) - (t - 1)) / 7),
        );
      }
      case "MegafleshOwned":
        return num(B[1][8]) > t ? (11 == t ? num(B[1][8]) - 11 : 1) : 0;
      case "TotUpgBonus":
        return stuff("RealLV", t) * BUBBA_UPG[t | 0].perLevel;
      case "T_FeatureUnlocked": {
        const gate = [1, 6, 9, 12, 15, 21][t];
        return gate !== undefined && 0.1 <= stuff("TotUpgBonus", gate) ? 1 : 0;
      }
      case "BubbaUnlocked":
        return ext.killsLeft50 == null ? null : 0 >= num(ext.killsLeft50) ? 1 : 0;
      default:
        throw new Error(`Bubbastuff: unknown "${e}"`);
    }
  }

  return { bubba: B, ext, stuff, missingExternal, rng };
}
