/** Guided first loop. One tap at a time. The flag lives outside the game save. */

export const TUTORIAL_KEY = "backyard-bloom-tutorial-v1";

export function emptyTutorialFlag() {
  return { done: false, hints: {} };
}

export function readTutorialFlag(raw) {
  if (!raw) return emptyTutorialFlag();
  try {
    const data = typeof raw === "string" ? JSON.parse(raw) : raw;
    return {
      done: !!data.done,
      hints: data.hints && typeof data.hints === "object" ? { ...data.hints } : {},
    };
  } catch (err) {
    return emptyTutorialFlag();
  }
}

export function writeTutorialFlag(flag) {
  return JSON.stringify({ done: !!flag.done, hints: flag.hints || {} });
}

export function reduceTutorial(step, action) {
  if (step === "plant" && action === "planted") return "water";
  if (step === "water" && action === "watered") return "harvest";
  if (step === "harvest" && action === "harvested") return "done";
  return step;
}

export function targetIndex(step, plots) {
  if (step === "plant") return plots.findIndex((plot) => !plot.plantId);
  if (step === "water") return plots.findIndex((plot) => plot.plantId && plot.growth < 1);
  if (step === "harvest") {
    const ripe = plots.findIndex((plot) => plot.plantId && plot.growth >= 1);
    if (ripe >= 0) return ripe;
    return plots.findIndex((plot) => plot.plantId);
  }
  return -1;
}

export function allowsTap(step, plot, index, target) {
  if (!step || step === "done") return true;
  if (!plot || index !== target) return false;
  if (step === "plant") return !plot.plantId;
  if (step === "water") return !!(plot.plantId && plot.growth < 1);
  if (step === "harvest") return !!(plot.plantId && plot.growth >= 1);
  return false;
}

export function tutorialLineKey(step, plot) {
  if (step === "plant") return "tutorial.plant";
  if (step === "water") return "tutorial.water";
  if (step === "harvest") return plot && plot.growth >= 1 ? "tutorial.harvest" : "tutorial.watch";
  return "";
}

export function openingStep(plots) {
  if (plots.some((plot) => !plot.plantId)) return "plant";
  if (plots.some((plot) => plot.plantId && plot.growth < 1 && !(plot.waterSeconds > 0))) return "water";
  if (plots.some((plot) => plot.plantId)) return "harvest";
  return "plant";
}

export function wordCount(text) {
  return String(text || "").trim().split(/\s+/).filter(Boolean).length;
}
