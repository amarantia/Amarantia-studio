/**
 * IDEA 001 — MATIZ. Primer caso real.
 * La historia personal NO se escribe aquí: se construye a partir de la grabación real de Amaranta.
 */
export const MATIZ_SEED = {
  title: "MATIZ — Tres visitas. Un desastre. Una idea.",
  source_url: "https://matiz-consulta-capilar.lau888.chatgpt.site/",
  raw_text:
    "Una experiencia insatisfactoria en la peluquería originó la idea de crear una herramienta inteligente de diagnóstico capilar. " +
    "El objetivo es ayudar a los profesionales a entender las expectativas de los clientes, analizar el cabello y apoyar la planificación técnica de los tratamientos. " +
    "La herramienta no promete resultados garantizados ni sustituye el criterio profesional.",
  accent_color: "#B0764F",
  validation: {
    problem: "Desajuste entre lo que la clienta espera y lo que el profesional entiende y planifica.",
    solution: "Consulta capilar asistida que ordena expectativas, analiza el cabello y apoya la planificación técnica.",
    audience: "Profesionales y salones de peluquería.",
    hypothesis: "Los profesionales pagarían por una herramienta que reduzca malentendidos y repeticiones de servicio.",
  },
  creative_brief: {
    title: "Tres visitas. Un desastre. Una idea.",
    must_include: [
      "Historia personal (grabación real)",
      "Problema",
      "Escenas de peluquería",
      "Visualización conceptual del análisis capilar (etiquetada como conceptual)",
      "Demostración real de MATIZ",
      "Presentación de la interfaz real",
      "Pregunta final de validación comercial",
    ],
    guardrails: ["No prometer resultados garantizados", "No sustituir el criterio profesional", "No inventar funcionalidades"],
  },
} as const;
