/**
 * Tarifas orientativas para estimar costes ANTES de ejecutar servicios de pago.
 * Son estimaciones: verifícalas con la tarifa vigente de cada proveedor y
 * actualiza `checkedOn` cuando lo hagas.
 */
export const RATES = {
  whisperUsdPerMinute: { value: 0.006, checkedOn: null as string | null },
  claudeUsdPerIdea: { value: 0.25, checkedOn: null as string | null },
  runwayUsdPerSecond: { value: 0.1, checkedOn: null as string | null },
  elevenlabsUsdPer1kChars: { value: 0.2, checkedOn: null as string | null },
  renderUsdPerMinute: { value: 0.05, checkedOn: null as string | null },
} as const;

export type Tier = "express" | "cinematic" | "wow";

export const TIERS: Record<Tier, { label: string; description: string; generatedSeconds: number; narrationChars: number }> = {
  express: { label: "EXPRESS", description: "Montaje rápido con tus propios materiales.", generatedSeconds: 0, narrationChars: 0 },
  cinematic: { label: "CINEMATIC", description: "Tus materiales y escenas generadas.", generatedSeconds: 25, narrationChars: 0 },
  wow: { label: "WOW", description: "Dirección artística avanzada, escenas, producto y motion graphics.", generatedSeconds: 90, narrationChars: 900 },
};

const usdToEur = () => Number(process.env.USD_TO_EUR ?? 0.92);

export interface CostEstimate {
  lines: { label: string; eur: number }[];
  totalEur: number;
  withinBudget: boolean;
}

export function estimateProduction(opts: { tier: Tier; sourceMinutes: number; finalSeconds: number; budgetCapEur: number }): CostEstimate {
  const t = TIERS[opts.tier];
  const fx = usdToEur();
  const lines = [
    { label: "Transcripción", eur: opts.sourceMinutes * RATES.whisperUsdPerMinute.value * fx },
    { label: "Inteligencia editorial", eur: RATES.claudeUsdPerIdea.value * fx },
    { label: "Escenas generadas", eur: t.generatedSeconds * RATES.runwayUsdPerSecond.value * fx },
    { label: "Narración", eur: (t.narrationChars / 1000) * RATES.elevenlabsUsdPer1kChars.value * fx },
    { label: "Render", eur: (opts.finalSeconds / 60) * RATES.renderUsdPerMinute.value * fx },
  ].filter((l) => l.eur > 0);
  const totalEur = Math.round(lines.reduce((s, l) => s + l.eur, 0) * 100) / 100;
  return { lines, totalEur, withinBudget: totalEur <= opts.budgetCapEur };
}
