import { plainText } from "../lib/wombats/author";
import { answerText, stepValueText, toleranceNote } from "../lib/wombats/answer";
import { frameWorldsOf, makeProblem } from "../lib/wombats/generate";
import { prettyWork } from "../lib/wombats/numbers";
import { GENERATORS } from "../lib/wombats/registry";
import type { Problem } from "../lib/wombats/types";
import { DEFAULT_WORDS } from "../lib/wombats/words";

/*
 * Prints problems in full, the way a reader meets them: story, question,
 * answer, the worked steps with their algebra, the mistakes the book knows,
 * the hints and the idea, and what the pictures show. For reading a
 * generator's work with your own eyes, which the checker cannot do.
 *
 *   npx tsx scripts/wombats-samples.ts high.kinematics     every generator with that prefix, one problem per frame
 *   npx tsx scripts/wombats-samples.ts university. 2       two per frame
 *   WOMBATS_SAMPLE_SEED=abc npx tsx ...                    a different seed
 */

const prefix = process.argv[2] ?? "";
const perFrame = Number(process.argv[3] ?? 1);
const seedBase = process.env.WOMBATS_SAMPLE_SEED ?? "sample";

export function describeProblem(p: Problem): string {
  const lines: string[] = [];
  lines.push(`### ${p.title} (${p.generator}, frame ${p.frame}, ${p.world}, seed ${p.seed})`);
  lines.push("");
  lines.push(p.story.map(plainText).join(" "));
  lines.push("");
  lines.push(`**${plainText(p.question)}**${toleranceNote(p.answer) ? ` (${toleranceNote(p.answer)})` : ""}`);
  lines.push("");
  lines.push(`Answer: ${answerText(p.answer)}`);
  lines.push("");
  p.steps.forEach((s, i) => {
    lines.push(`${i + 1}. ${s.say}${s.show ? ` ${prettyWork(s.show)}.` : ""} \`${prettyWork(s.work)} = ${stepValueText(s)}\``);
  });
  if (p.mistakes.length) {
    lines.push("");
    lines.push("Mistakes it knows:");
    for (const m of p.mistakes) {
      const picked = p.answer.kind === "number" ? answerText({ ...p.answer, value: m.value }) : p.answer.options[m.option ?? -1] ?? "?";
      lines.push(`- ${picked}: ${m.why} (step ${m.step + 1})`);
    }
  }
  lines.push("");
  lines.push(`Hints: ${p.hints.join(" / ")}`);
  lines.push(`Idea: ${p.idea}`);
  lines.push(`Relation: ${p.relations.find((r) => r.right)?.says}`);
  lines.push(`Picture: props ${(p.scene.props ?? []).map((x) => x.kind + (x.label ? ` "${x.label}"` : "")).join(", ") || "none"}`);
  lines.push(`Diagram: ${p.diagram ? JSON.stringify(p.diagram, (_, v) => (typeof v === "number" ? Number(v.toFixed(3)) : v)) : "none"}`);
  return lines.join("\n");
}

function main() {
  for (const g of GENERATORS.filter((x) => x.id.startsWith(prefix))) {
    for (const frame of g.frames) {
      for (let i = 0; i < perFrame; i++) {
        const worlds = frameWorldsOf(g, frame);
        const p = makeProblem({ seed: `${seedBase}-${i}`, generator: g.id, frame, world: worlds[(i * 7 + frame.length) % worlds.length], words: DEFAULT_WORDS });
        console.log(describeProblem(p));
        console.log("");
      }
    }
  }
}

if (process.argv[1]?.includes("wombats-samples")) main();
