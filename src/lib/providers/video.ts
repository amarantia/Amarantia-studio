/**
 * Contrato común para proveedores de vídeo generado (Runway primero).
 * Añadir un proveedor = implementar esta interfaz y registrarlo; el pipeline no cambia.
 */
export interface VideoGenerationRequest {
  prompt: string;
  durationS: number;
  aspectRatio: "9:16" | "16:9" | "1:1";
  /** Imagen de referencia propia (URL firmada temporal). */
  referenceImageUrl?: string;
  seed?: number;
}

export interface VideoGenerationTask {
  provider: string;
  externalId: string;
  status: "pending" | "running" | "succeeded" | "failed";
  outputUrl?: string;
  error?: string;
}

export interface VideoProvider {
  id: string;
  /** Coste estimado en USD antes de ejecutar. */
  estimateUsd(req: VideoGenerationRequest): number;
  start(req: VideoGenerationRequest): Promise<VideoGenerationTask>;
  poll(externalId: string): Promise<VideoGenerationTask>;
}
