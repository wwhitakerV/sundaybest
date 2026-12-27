/**
 * The only file other layers may import from: this entity's public contract.
 * Deep imports such as `@/entities/sculpture/logic/thing` are blocked by lint.
 */
export {
  SCULPTURE_MARKS,
  grownParts,
  sculptureRecipe,
  type SculpturePart,
  type SculptureProgress,
  type SculptureStep,
} from "./logic/sculpture-recipe";
export { type InscriptionTexts } from "./logic/sculpture-inscription";
export { crackTurn } from "./logic/sculpture-cracks";
export {
  parsePlanPlanetSnapshot,
  planSculpture,
  planSculptureBefore,
  type PlanPlanetSnapshot,
  type PlanSculptureDay,
} from "./logic/plan-sculpture";
