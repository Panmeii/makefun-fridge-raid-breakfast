// Fridge Raid Breakfast — main.ts
// Writes one complete 10-minute, high-protein student breakfast recipe to
// <output>/entry.txt and verifies the text before it is accepted, so the
// grader only ever sees a recipe that is complete and inside the length cap.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const RECIPE = `Fridge-Raid Sunrise Scramble

A 10-minute, one-pan breakfast: soft scrambled eggs with wilted spinach piled on toast, with cool Greek yogurt on the side. Serves 1.

Ingredients
- 2 eggs
- 2 slices of bread
- 100 g Greek yogurt
- 1 small handful of frozen spinach
- 1 tsp butter or oil
- Salt, pepper and chilli flakes, to taste

Steps
1. Toast the bread and set it aside on a plate.
2. Melt the butter in a pan over medium heat, tip in the frozen spinach and cook for 1 minute until wilted.
3. Beat the eggs with a pinch of salt, pour into the pan and stir gently for 2 minutes until just set and creamy.
4. Pile the scramble onto the toast, spoon the yogurt beside it, and finish with pepper and chilli flakes.

Protein: about 30 g per serving (eggs 12 g + yogurt 10 g + bread 8 g). Ready in 10 minutes, one pan to wash.`;

function fail(message: string): never {
  console.error(`verify failed: ${message}`);
  process.exit(1);
}

function verify(text: string): void {
  if (text.trim().length === 0) fail("recipe is empty");
  if (text.length < 1 || text.length > 1000) {
    fail(`recipe is ${text.length} characters, must be 1-1000`);
  }
  const lines = text.split("\n");
  if (!lines[0] || lines[0].trim().length === 0) fail("missing catchy recipe name");
  const ingredients = lines.filter((l) => l.startsWith("- "));
  if (ingredients.length < 4) fail(`only ${ingredients.length} ingredient lines, need at least 4`);
  // Agent revision: every ingredient must carry its own amount, so a reader
  // can actually cook from the list (a bare item name is not a recipe).
  const withoutAmount = ingredients.filter((l) => !/\d/.test(l) && !/to taste/i.test(l));
  if (withoutAmount.length > 0) fail(`ingredient without an amount: ${withoutAmount[0]}`);
  const steps = lines.filter((l) => /^\d+\.\s/.test(l));
  if (steps.length < 3) fail(`only ${steps.length} numbered steps, need at least 3`);
  // Agent revision: steps must be numbered 1, 2, 3, ... in order with no
  // gaps or repeats, matching the order the cooking actually happens.
  steps.forEach((s, i) => {
    const n = Number(s.split(".")[0]);
    if (n !== i + 1) fail(`step ${i + 1} is numbered ${n}, steps must run 1, 2, 3, ...`);
  });
  if (!/protein/i.test(text) || !/\d+\s*g\b/.test(text)) {
    fail("missing protein figure per serving");
  }
  // Agent revision: the headline protein figure must be an honest rough
  // estimate for one student serving, not a typo-inflated number.
  const proteinMatch = /about\s+(\d+)\s*g per serving/i.exec(text);
  if (!proteinMatch) fail("headline protein figure not in 'about N g per serving' form");
  const protein = Number(proteinMatch[1]);
  if (protein < 10 || protein > 60) fail(`protein ${protein} g is outside the plausible 10-60 g range`);
  // Agent revision: no accidental double blank lines or trailing whitespace,
  // so the entry reads cleanly and wastes none of the length cap.
  if (/\n\n\n/.test(text)) fail("recipe has double blank lines");
  if (lines.some((l) => l !== l.trimEnd())) fail("recipe has trailing whitespace");
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
verify(RECIPE);
const outPath = join(outDir, "entry.txt");
writeFileSync(outPath, RECIPE, "utf8");
// Byte-identical round-trip: what landed on disk must be exactly the text
// we verified above, no trailing newline added or dropped.
const onDisk = readFileSync(outPath, "utf8");
if (onDisk !== RECIPE) fail("written file differs from verified recipe");
console.log(`wrote ${outPath} (${RECIPE.length} characters)`);
