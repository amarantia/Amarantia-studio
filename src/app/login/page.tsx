import { sendMagicLink } from "./actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ sent?: string; error?: string }> }) {
  const { sent, error } = await searchParams;
  return (
    <main className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-6">
      <p className="eyebrow">Acceso privado</p>
      <h1 className="display mt-3 text-5xl">Amaranta Studio</h1>
      {sent ? (
        <p className="mt-8 text-lg text-muted">Si el correo está autorizado, te hemos enviado un enlace de acceso.</p>
      ) : (
        <form action={sendMagicLink} className="mt-10 flex flex-col gap-4">
          <input name="email" type="email" required autoComplete="email" placeholder="tu correo" className="field" />
          <button className="btn-primary">Enviar enlace</button>
          {error && <p className="text-sm text-accent">El enlace no es válido o ha caducado.</p>}
        </form>
      )}
    </main>
  );
}
