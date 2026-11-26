import { IdeaComposer } from "@/components/IdeaComposer";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-5 pb-16 pt-10 sm:px-8 sm:pt-20">
      <p className="eyebrow">Cuestionar · Imaginar · Crear · Experimentar · Transformar</p>
      <h1 className="display mt-5 text-[3.2rem] sm:text-[5.5rem]">¿Qué se te ha ocurrido hoy?</h1>
      <div className="mt-10 sm:mt-14">
        <IdeaComposer />
      </div>
    </main>
  );
}
