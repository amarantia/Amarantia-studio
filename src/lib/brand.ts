/** Brand DNA por defecto. Se guarda y edita en la tabla `brand_dna`. */
export const DEFAULT_BRAND_DNA = {
  name: "AMARANTA",
  claim: "FROM IDEA TO REALITY",
  pillars: ["Cuestionar", "Imaginar", "Crear", "Experimentar", "Transformar"],
  palette: { carbon: "#141414", porcelain: "#F7F5F2", ivory: "#EFE9DF", accentDefault: "#8C2F39" },
  typography: { display: "Instrument Serif", text: "Inter Tight" },
  references: ["Apple", "A24", "NOWNESS", "documental creativo", "revistas independientes de diseño"],
  avoid: [
    "estética genérica de inteligencia artificial",
    "avatares artificiales innecesarios",
    "exceso de efectos",
    "transiciones vulgares",
    "tipografías motivacionales",
    "estética de coach",
    "stock corporativo genérico",
  ],
  video: { width: 1080, height: 1920, fps: 30, codec: "h264", audio: "aac", safeAreaPct: { top: 14, bottom: 20, sides: 6 } },
  signature: ["AMARANTA", "FROM IDEA TO REALITY"],
} as const;

export const ideaCode = (n: number) => `IDEA ${String(n).padStart(3, "0")}`;

export const STATUSES = [
  ["idea", "Idea"],
  ["concepto", "Concepto"],
  ["storyboard", "Storyboard"],
  ["produccion", "Producción"],
  ["edicion", "Edición"],
  ["aprobacion", "Aprobación"],
  ["programado", "Programado"],
  ["publicado", "Publicado"],
  ["aprendizaje", "Aprendizaje"],
] as const;

export type IdeaStatus = (typeof STATUSES)[number][0];
