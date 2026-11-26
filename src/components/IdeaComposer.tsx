"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";
import { createIdea, registerAssets } from "@/app/actions";

type Pending = { file: File; label: string };

export function IdeaComposer() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [files, setFiles] = useState<Pending[]>([]);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);

  const addFiles = (list: FileList | null) =>
    list && setFiles((f) => [...f, ...Array.from(list).map((file) => ({ file, label: file.name }))]);

  async function toggleRecording() {
    if (recording) {
      recorder.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunks.current = [];
      rec.ondataavailable = (e) => chunks.current.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const type = rec.mimeType || "audio/webm";
        const ext = type.includes("mp4") ? "m4a" : "webm";
        const file = new File(chunks.current, `nota-de-voz-${Date.now()}.${ext}`, { type });
        setFiles((f) => [...f, { file, label: "Nota de voz" }]);
        setRecording(false);
      };
      rec.start();
      recorder.current = rec;
      setRecording(true);
    } catch {
      setError("No se ha podido acceder al micrófono.");
    }
  }

  const empty = !text.trim() && !url.trim() && files.length === 0;

  async function submit() {
    setError(null);
    try {
      setBusy("Guardando la idea…");
      const idea = await createIdea({ text, url });
      const supabase = createClient();
      const uploaded = [];
      for (const [i, { file }] of files.entries()) {
        setBusy(`Subiendo ${i + 1} de ${files.length}…`);
        const safe = file.name.normalize("NFKD").replace(/[^\w.-]+/g, "-").slice(-80);
        const path = `${idea.ownerId}/${idea.id}/${Date.now()}-${safe}`;
        const { error: upErr } = await supabase.storage.from("materials").upload(path, file, { contentType: file.type });
        if (upErr) throw new Error(upErr.message);
        uploaded.push({ storagePath: path, mimeType: file.type || "application/octet-stream", sizeBytes: file.size });
      }
      setBusy("Preparando el análisis…");
      await registerAssets(idea.id, uploaded);
      router.push(`/ideas/${idea.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Algo ha fallado.");
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={5}
        placeholder="Cuéntalo como te salga."
        className="field resize-none text-lg leading-relaxed"
      />
      <input value={url} onChange={(e) => setUrl(e.target.value)} type="url" placeholder="Enlace a la app o al proyecto (opcional)" className="field" />

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={toggleRecording} className={`btn-ghost ${recording ? "border-accent text-accent" : ""}`}>
          {recording ? "● Detener grabación" : "Grabar voz"}
        </button>
        <label className="btn-ghost cursor-pointer">
          Vídeo
          <input type="file" accept="video/*" capture="user" className="hidden" onChange={(e) => addFiles(e.target.files)} />
        </label>
        <label className="btn-ghost cursor-pointer">
          Fotos
          <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} />
        </label>
        <label className="btn-ghost cursor-pointer">
          Documentos
          <input type="file" accept=".pdf,.doc,.docx,.txt,.md,.key,.pptx" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} />
        </label>
      </div>

      {files.length > 0 && (
        <ul className="flex flex-col gap-2 text-sm">
          {files.map((f, i) => (
            <li key={i} className="flex items-center justify-between border-b border-line pb-2">
              <span className="truncate">{f.label}</span>
              <button type="button" className="text-muted hover:text-accent" onClick={() => setFiles((all) => all.filter((_, j) => j !== i))}>
                Quitar
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center gap-4">
        <button onClick={submit} disabled={empty || Boolean(busy) || recording} className="btn-primary">
          {busy ?? "Empezar"}
        </button>
        {error && <p className="text-sm text-accent">{error}</p>}
      </div>
    </div>
  );
}
