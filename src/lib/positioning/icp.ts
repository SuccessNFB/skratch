/**
 * The one ICP behind the ICEKEY offer.
 *
 * Every public page, the structured data and llms.txt read these values, so a
 * change to the target company cannot drift between the landing page and the
 * checkout.
 *
 * This is one market, not "every B2B": recruitment firms and headhunting
 * practices that develop client relationships with HR, executive and business
 * unit decision makers from an existing pool of contacts.
 */
const SECTOR = "cabinets de recrutement spécialisés et chasseurs de têtes";
const BUYERS = "DRH, dirigeants et directeurs de business unit";

export const ICP = {
  sector: SECTOR,
  short: SECTOR,
  buyers: BUYERS,
  decisionMakers: "fondateur ou associé gérant du cabinet, directeur de practice",
  base: "un vivier existant de décideurs à relancer sur LinkedIn, par e-mail et sur WhatsApp",
  channels: "LinkedIn, l’e-mail et WhatsApp",
  full: `cabinets de recrutement spécialisés et chasseurs de têtes qui développent leur clientèle auprès de ${BUYERS} et relancent leur vivier existant`,
  exclusions:
    "Pas pour les plateformes d’intérim généralistes, le recrutement volumique non qualifié, les recruteurs freelances isolés ni les cabinets sans démarche commerciale active.",
} as const;
