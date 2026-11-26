# AMARANTA STUDIO — Plan técnico

> From idea to reality.

Documento vivo. Recoge la arquitectura, las API necesarias, los costes, los permisos, los riesgos y el orden de construcción. Todo lo que aparece como **[VERIFICAR]** es una estimación o un requisito externo que hay que confirmar con el proveedor antes de usarlo en producción.

---

## 1. Arquitectura

```
 Móvil / escritorio
        │
        ▼
┌─────────────────────────┐        ┌──────────────────────────────┐
│  Next.js (Vercel)       │        │  Supabase                    │
│  - UI, editor, dashboard│◄──────►│  - Auth (solo propietaria)   │
│  - Server Actions       │        │  - Postgres + RLS            │
│  - Rutas API ligeras    │        │  - Storage privado           │
│  - Webhooks entrantes   │        │  - Vault (tokens Instagram)  │
│  NUNCA vídeo pesado     │        │  - Tabla `jobs` = cola       │
└──────────┬──────────────┘        └──────────────┬───────────────┘
           │ encola trabajos (INSERT jobs)        │ reclama trabajos
           │                                      │ (FOR UPDATE SKIP LOCKED)
           ▼                                      ▼
                         ┌──────────────────────────────────────┐
                         │  Worker de medios (Railway, Docker)  │
                         │  - FFmpeg (silencios, audio, H.264)  │
                         │  - Remotion (composición y render)   │
                         │  - Playwright (capturas de producto) │
                         │  - Llamadas a Runway / ElevenLabs    │
                         │  - Publicación Instagram (programada)│
                         └──────────────────────────────────────┘
```

### Decisiones clave

| Decisión | Elegido | Por qué | Contra |
|---|---|---|---|
| Cola de trabajos | Tabla `jobs` en Postgres con `claim_job()` (`SKIP LOCKED`) | Una pieza menos: sin Redis, todo auditable en la misma base, transaccional con el resto de datos | Menos throughput que BullMQ; irrelevante para una sola usuaria |
| Vídeo pesado | Worker persistente en Railway | Las funciones de Vercel tienen límite de tiempo y memoria; Remotion necesita Chromium y FFmpeg | Un servicio más que mantener y pagar (~5–20 $/mes) **[VERIFICAR]** |
| Composición | Remotion (React) + FFmpeg | Plantillas como código: la identidad visual es reproducible y versionable | Remotion requiere licencia de empresa si la empresa supera 3 personas **[VERIFICAR]** |
| Proveedores de vídeo IA | Interfaz `VideoProvider` con adaptadores (Runway primero) | Permite cambiar de proveedor sin tocar el pipeline | Cada adaptador hay que mantenerlo |
| Tokens Instagram | Supabase Vault, nunca en tablas planas ni en el cliente | Cifrado en reposo y acceso solo con service role | Requiere funciones SQL específicas |
| Programación de publicaciones | Propia (worker + `scheduled_at`) | La API de Instagram no programa publicaciones | Si el worker cae a esa hora, se publica al recuperarse; se avisa |
| Multiusuario | No. Un único correo autorizado (`OWNER_EMAIL`) + RLS por `owner_id` | Es un sistema privado | Si mañana entra un equipo, habrá que añadir roles |

### Modo demostración

Cada integración comprueba sus credenciales en `src/lib/providers/registry.ts`. Si faltan:

- La interfaz muestra la etiqueta **DEMO · sin credenciales de X** en el paso afectado.
- El trabajo se marca `blocked_missing_credentials`, **no** se simula un resultado.
- Lo que sí funciona en local sin claves: la entrada de ideas, el almacenamiento y el dashboard.

---

## 2. API y servicios necesarios

| Servicio | Uso | Credencial | Fase | Notas |
|---|---|---|---|---|
| Supabase | Auth, BD, Storage, Vault | URL, anon key, service role key | 1 | Plan Free sirve para empezar; Storage de vídeo hará necesario Pro (25 $/mes) pronto **[VERIFICAR]** |
| Anthropic (Claude) | Análisis de la idea, director creativo, guiones, edición por lenguaje natural, textos editoriales | `ANTHROPIC_API_KEY` | 1 | Modelo por defecto en `.env` |
| OpenAI Whisper | Transcripción con marcas de tiempo por palabra | `OPENAI_API_KEY` | 1 | `whisper-1` con `timestamp_granularities=word` |
| Remotion + FFmpeg | Montaje y render | — (licencia) | 1 | Se ejecuta en el worker |
| Railway | Worker de medios | Cuenta Railway | 1 | Docker con Chromium + FFmpeg |
| Playwright | Capturas y grabación de productos web | — | 2 | En el worker |
| Runway | Clips cinematográficos | `RUNWAY_API_KEY` | 2 | Adaptador intercambiable |
| ElevenLabs | Narración con voz autorizada | `ELEVENLABS_API_KEY` | 2 | Solo con consentimiento registrado |
| Música con licencia | Banda sonora | Depende del proveedor | 2 | Ver riesgo R4 |
| Meta / Instagram API | Publicar Reels, comentarios, métricas | App de Meta + OAuth | 3 | Ver sección 4 |

---

## 3. Costes estimados

Todas las cifras son orientativas **[VERIFICAR]** con las tarifas vigentes de cada proveedor. El sistema guarda las tarifas en `src/lib/costs.ts` y muestra siempre la estimación **antes** de ejecutar servicios de pago. Además, rechaza el trabajo si supera el presupuesto máximo fijado.

| Concepto | Tarifa aproximada |
|---|---|
| Transcripción Whisper | 0,006 $/min |
| Claude (análisis + 3 conceptos + textos) | 0,05–0,40 $ por idea |
| Runway (clip generado) | 0,05–0,15 $/segundo según modelo |
| ElevenLabs (narración) | Depende del plan; del orden de 0,10–0,30 $/1.000 caracteres |
| Render en Railway | Céntimos por vídeo; la base fija es la suscripción |

| Nivel | Qué incluye | Coste estimado por vídeo |
|---|---|---|
| **EXPRESS** | Material propio, cortes, subtítulos, titulares, música | 0,10–0,60 $ |
| **CINEMATIC** | EXPRESS + 4–6 escenas generadas (≈25 s) + capturas de producto | 2–6 $ |
| **WOW** | CINEMATIC + 10–15 escenas, motion graphics de producto, narración | 8–25 $ |

Costes fijos mensuales previsibles: Supabase Pro (si hace falta), Railway, plan de ElevenLabs y biblioteca musical.

---

## 4. Instagram: requisitos y permisos

- La cuenta **@lau.fernandez.es** debe ser **profesional** (Empresa o Creador).
- Crear una app en Meta for Developers con el producto **Instagram API con inicio de sesión de Instagram**. No necesita una página de Facebook vinculada **[VERIFICAR]** con la configuración vigente al crearla.
- Permisos previstos: `instagram_business_basic`, `instagram_business_content_publish`, `instagram_business_manage_comments` e `instagram_business_manage_insights`.
- **Uso privado:** mientras la app esté en modo desarrollo y la cuenta tenga un rol en la app (tester), se puede publicar sin pasar la revisión de Meta. Es la vía recomendada para un sistema de uso personal **[VERIFICAR]**.
- Tokens de larga duración (unos 60 días). El worker los renueva antes de que caduquen.
- Flujo de publicación: subir el MP4 a una URL firmada y temporal → crear el contenedor `REELS` (`video_url`, `caption`, `cover_url` o `thumb_offset`) → consultar `status_code` hasta `FINISHED` → `media_publish` **solo si existe aprobación expresa registrada** → guardar `media_id` y `permalink`.
- Límite de publicaciones por API en 24 h: se consulta `content_publishing_limit` antes de publicar.
- Antes de publicar se verifica que el `username` conectado es `lau.fernandez.es`. Si no coincide, se bloquea la publicación.

---

## 5. Seguridad y control

- Autenticación con enlace mágico. Solo se admite el correo configurado en `OWNER_EMAIL`; cualquier otro correo se rechaza en el servidor.
- RLS en **todas** las tablas: `owner_id = auth.uid()`.
- Storage privado; acceso solo mediante URL firmada de corta duración.
- Los secretos solo existen en el servidor. Nunca se usa el prefijo `NEXT_PUBLIC_` para claves.
- **Consentimiento por proveedor** (`provider_consents`): la app lo comprueba al encolar y el worker vuelve a comprobarlo justo antes de enviar nada. Antes de enviar material personal a un tercero (OpenAI, Runway, ElevenLabs…) debe existir un consentimiento activo para ese proveedor y finalidad. Si no existe, el trabajo queda bloqueado y se pide autorización en la interfaz.
- **Consentimiento de voz** (`voice_consents`): la clonación de voz exige un registro explícito con la muestra y la fecha.
- **Publicaciones duplicadas:** índice único por `(render_id, platform)` y clave de idempotencia por trabajo.
- **Recuperación:** los trabajos llevan `locked_at`; si un worker muere, el trabajo vuelve a la cola tras el tiempo de espera, con un número máximo de reintentos y backoff.
- **Derechos:** cada recurso guarda su origen (`own`, `licensed`, `generated`, `capture`) y su licencia. Un render no se puede aprobar si contiene recursos sin derechos claros.
- **Honestidad del contenido:** los prompts del director creativo prohíben inventar experiencias, testimonios, resultados o funcionalidades. En el Product Showcase solo se usan capturas reales; las visualizaciones conceptuales se etiquetan como tales.

---

## 6. Riesgos y decisiones abiertas

| # | Riesgo | Impacto | Mitigación propuesta |
|---|---|---|---|
| R1 | Coste de vídeo generado (WOW) se dispara | Alto | Presupuesto máximo por producción, estimación previa obligatoria y regeneración por escena, no del vídeo entero |
| R2 | Calidad «estética IA genérica» | Alto | Brand DNA estricto, prompts con referencias de dirección de arte y prioridad al material propio; lo generado es complemento |
| R3 | Licencia de Remotion | Medio | Confirmar el tamaño de la empresa. Alternativa: plantillas solo con FFmpeg (menos flexibles) |
| R4 | Música con licencia vía API | Alto | Instagram puede silenciar audio sin licencia. Propuesta: biblioteca propia con licencia (p. ej. una suscripción de música para creadores) subida al sistema con su licencia registrada |
| R5 | La URL de MATIZ (`*.chatgpt.site`) puede no ser accesible desde el worker o cambiar | Medio | Comprobación de accesibilidad y, si falla, pedir capturas o una grabación |
| R6 | Cambios en la API de Meta | Medio | Capa `instagram/` aislada, con versión de la Graph API en `.env` |
| R7 | Privacidad del material personal | Alto | Consentimiento por proveedor, Storage privado, sin entrenamiento de terceros cuando el proveedor permita desactivarlo |

---

## 7. Fases

### Fase 1 — Núcleo real (en curso)
1. ✅ Proyecto Next.js + Tailwind + TypeScript.
2. ✅ Esquema de base de datos, RLS, Storage y cola.
3. ✅ Autenticación privada.
4. ✅ Pantalla «¿Qué se te ha ocurrido hoy?»: texto, enlace y archivos (voz, vídeo, fotos, documentos) subidos a Storage privado.
5. ✅ Dashboard con estados.
6. ⏳ Análisis de la idea con Claude (idea central, problema, historia, público, gancho…).
7. ⏳ Director creativo: tres conceptos (THE IDEA / THE CREATION / WHAT IF?).
8. ⏳ Worker en Railway: transcripción Whisper, detección de silencios con FFmpeg, subtítulos palabra a palabra y montaje EXPRESS con Remotion.

### Fase 2 — Cine y producto
Adaptador Runway, Product Showcase con Playwright, mockups de dispositivo, motion graphics, narración con ElevenLabs, portadas automáticas y editor con timeline.

### Fase 3 — Instagram
OAuth, Vault, verificación de cuenta, contenedor REELS, aprobación expresa, publicación y registro.

### Fase 4 — Laboratorio y calendario
Calendario editorial, métricas, clasificación de comentarios (popularidad / interés declarado / intención de compra) y fichas de validación.

### Fase 5 — Mejora continua
Aprendizaje de qué ganchos y formatos funcionan, y su aplicación en la dirección creativa.

---

## 8. Primer caso: IDEA 001 — MATIZ

- URL: https://matiz-consulta-capilar.lau888.chatgpt.site/
- Título: «Tres visitas. Un desastre. Una idea.»
- Se carga desde el dashboard («Cargar IDEA 001 — MATIZ»), definido en `src/lib/seed/matiz.ts`. La historia personal **no** se redacta por adelantado: se construye con la grabación real de Amaranta.
- Límite editorial: MATIZ apoya el criterio profesional; no promete resultados ni lo sustituye.
