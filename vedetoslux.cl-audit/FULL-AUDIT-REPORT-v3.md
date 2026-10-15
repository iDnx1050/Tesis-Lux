# Auditoría SEO v3 — vedetoslux.cl (sitio publicado)

| Campo | Valor |
|---|---|
| Fecha | 2026-10-15 |
| Versión auditada | **Sitio publicado** en Netlify, `main` = `12ce95c` (incluye las Fases 1 y 2) |
| Versiones anteriores | v1 (`FULL-AUDIT-REPORT.md`, sitio publicado antes de los cambios, 47/100) · v2 (`FULL-AUDIT-REPORT-v2.md`, rama en build local, 75/100) |
| Herramienta | claude-seo v2.4.2 (`/seo audit`) vía Claude Code |
| Alcance | 20 URLs del sitemap + rastreo de enlaces internos (21 respuestas, todas 200) |

> **Limitaciones.** PageSpeed Insights sin API key sigue devolviendo "cuota diaria excedida": no hay Lighthouse oficial ni datos de campo CrUX. El rendimiento se midió en laboratorio con Playwright + Edge, sin throttling de red, en **tres corridas** por la alta variación del tiempo de respuesta del servidor. Sin Search Console no se verificó la indexación.

---

## 1. Resumen ejecutivo

### SEO Health Score: **74 / 100** (v1: 47 → **+27**; v2 en local: 75)

| Categoría | Peso | v1 | v2 (local) | v3 (publicado) | Aporte v3 |
|---|---:|---:|---:|---:|---:|
| SEO técnico | 22 % | 60 | 82 | 80 | 17,6 |
| Calidad de contenido | 23 % | 50 | 55 | 55 | 12,7 |
| SEO on-page | 20 % | 38 | 90 | 86 | 17,2 |
| Schema / datos estructurados | 10 % | 5 | 85 | 85 | 8,5 |
| Rendimiento (CWV) | 10 % | 62 | 72 | 68 | 6,8 |
| Preparación para búsqueda con IA | 10 % | 50 | 68 | 70 | 7,0 |
| Imágenes | 5 % | 60 | 82 | 82 | 4,1 |
| **Total** | | **47** | **75** | **74** | |

El despliegue confirmó en producción todo lo de v2. Baja un punto respecto de v2 por dos cosas que solo se ven en el sitio real o que v2 pasó por alto:

1. **Tiempo de respuesta del servidor muy variable (0,5–3 s)**, que arrastra el LCP.
2. **Los 10 perfiles tienen el `<title>` sin la marca** ("Benjamin — Show privado en Santiago"). *Corrección a v2:* el informe v2 afirmaba que el título incluía "\| Luxx Producciones"; eso solo era cierto para `og:title`.

---

## 2. Verificación del despliegue (v2 → producción)

| Cambio | Estado en vedetoslux.cl |
|---|---|
| Títulos y descripciones únicos | ✅ 0 duplicados en 20 páginas |
| Canónicas | ✅ 20/20 |
| Open Graph propio + imagen | ✅ 20/20; `/og/benjamin.jpg` 24 KB, `/opengraph-image.jpg` 51 KB |
| Un H1 por página | ✅ 20/20 |
| JSON-LD | ✅ Organization + WebSite en todas; EntertainmentBusiness en home; Service + BreadcrumbList en perfiles |
| `rating=adult` | ✅ |
| `/conjuntos` noindex y fuera del sitemap | ✅ |
| `lastmod` fijo | ✅ `2026-10-14` |
| robots.txt sin `Host` | ✅ |
| `favicon.ico`, `apple-touch-icon`, `logo.png` | ✅ 200 |
| `/llms.txt` | ✅ 200, `text/markdown`; **pasa** el chequeo de agentes de la skill |
| Imágenes WebP | ✅ p. ej. `Paulo 1.webp` 108 KB (antes 2,3 MB) |
| Video móvil | ✅ la home en móvil descarga `magicmike-mobile.mp4` |

---

## 3. Delta desde v2

### Nuevos

| # | Severidad | Hallazgo | Evidencia | Recomendación |
|---|---|---|---|---|
| N5 | **Alta** | TTFB entre 0,5 y 3 s según la corrida | Home escritorio: 3 013 / 2 976 / 496 ms en tres corridas; `/galeria` móvil: 496 / 2 849 / 837 ms. `Cache-Control: no-store` en todo el HTML. El LCP sigue al TTFB: home móvil 2,5 / 3,5 / 3,8 s | La causa es el render dinámico obligatorio (`await connection()` en `app/layout.tsx`, por el CSP con nonce) más los arranques en frío de las funciones de Netlify. Opciones, de menor a mayor esfuerzo: (a) medir en Netlify → Functions cuánto tarda cada invocación; (b) pasar el CSP a hashes (`experimental.sri` de Next.js) para volver a prerenderizar las páginas estáticas y legales; (c) servir HTML con caché corta en el CDN. Se puede comprobar que funcionó si el TTFB queda bajo 0,8 s en 5 corridas seguidas |
| N6 | Media | `<title>` de los 10 perfiles sin la marca | "Benjamin — Show privado en Santiago" (35 caracteres). El `og:title` sí la tiene. Causa: `app/vedetos/layout.tsx` define `title: 'Artistas'` como texto simple, y así corta la plantilla del layout raíz para sus hijos | En `app/vedetos/layout.tsx` declarar el título como `{ absolute: 'Artistas \| Luxx Producciones', template: '%s \| Luxx Producciones' }`. Cambio de una línea |

### Resueltos desde v2
Ninguno nuevo: v2 ya contaba los cambios. Todos se confirmaron en producción (§2).

### Persistentes (de v1/v2)

| # | Severidad | Hallazgo |
|---|---|---|
| C1 | **Alta** | Calificaciones y cifras sin respaldo visibles ("4.82 (67 reseñas)", "500+ eventos", "Perfil verificado") |
| P1 | Media | Videos de 5,6 MB (escritorio) y 3,8 MB (móvil): la home pesa 6,2 MB en escritorio y 4,8 MB en móvil |
| C2 | Media | Contenido delgado: `/galeria` 73 palabras, `/contacto` 69, `/nosotros` 144 |
| C3 | Media | Perfiles ≈ 73 % similares entre sí |
| C4 | Media | Sin preguntas frecuentes ni pasajes citables |
| N1 | Baja | Descripciones de perfiles de 209–237 caracteres (Google muestra ~155; el precio va al inicio) |
| N2 | Baja | `Service.provider` apunta a `#business`, que solo se declara en la home |
| N4 | Baja | 5 imágenes pesadas sin uso en `public/` |
| P2 | Baja | En la home móvil el LCP es el texto del aviso de edad |
| P4 | Baja | CLS 0,082 en `/galeria` (escritorio) |
| C5, C6, I2 | Baja | Sin razón social/RUT; dominio de correo distinto; nombres de archivo con espacios |

---

## 4. Rendimiento medido en producción

| Página | Perfil | v1 peso | v3 peso | v3 TTFB (3 corridas) | v3 LCP (3 corridas) |
|---|---|---:|---:|---|---|
| `/` | Móvil | 7,3 MB | **4,8 MB** | 835 / 1 071 / 2 205 ms | 2,5 / 3,5 / 3,8 s |
| `/` | Escritorio | 6,2 MB | 6,2 MB | 3 013 / 2 976 / 496 ms | 3,4 / 3,4 / 1,0 s |
| `/vedetos` | Móvil | 0,7 MB | 0,8 MB | 481 / 792 / 908 ms | 4,2* / 2,1 / 2,2 s |
| `/vedetos/benjamin` | Móvil | 6,0 MB | **0,65 MB** | 979 ms | 1,5 s |
| `/galeria` | Móvil | 0,6 MB | 0,6 MB | 496 / 2 849 / 837 ms | 3,3 / 3,8 / 1,7 s |

\* Primera visita tras el deploy: el optimizador de imágenes de Next.js generaba por primera vez las versiones de los WebP nuevos.

**Lectura:** el peso en móvil bajó mucho (perfiles −89 %). El cuello de botella dejó de ser el peso: ahora es el **tiempo de respuesta del servidor**, que varía hasta 6× entre visitas. CLS sigue en 0 en casi todo.

---

## 5. Agentes IA y GEO (sitio real)

| Chequeo | v1 | v3 |
|---|---|---|
| Contenido sin JS | ✅ | ✅ |
| robots.txt permite bots de IA | ✅ | ✅ |
| `llms.txt` válido | ❌ 404 | ✅ pasa (H1, resumen, 17 enlaces) |
| Entidad estructurada (JSON-LD + `sameAs`) | ❌ | ✅ |
| 404 reales | ✅ | ✅ |
| `Content-Signal` / Markdown / WebMCP | ℹ️ opcional | ℹ️ opcional |
| Pasajes citables (preguntas y respuestas) | ❌ | ❌ (C4) |

---

## 6. Acciones prioritarias

| # | Acción | Esfuerzo | Desbloquea | Cómo saber si funcionó | Indicador a vigilar |
|---|---|---|---|---|---|
| 1 | Corregir el título de los perfiles (N6) | 5 min | On-page → ~90 | `<title>` de `/vedetos/benjamin` termina en "\| Luxx Producciones" | Títulos en Search Console → Rendimiento |
| 2 | Diagnosticar el TTFB (N5): revisar los tiempos de las funciones en Netlify y evaluar CSP con hashes | 1–2 días | Rendimiento → ~80 | TTFB < 0,8 s en 5 corridas seguidas | Informe de Core Web Vitals en Search Console (requiere tráfico) |
| 3 | Decidir sobre reseñas de demo (C1) | Decisión tuya | Contenido, confianza | No aparecen cifras sin respaldo en los perfiles | — |
| 4 | Recomprimir videos (P1), requiere ffmpeg | 30 min | Peso de la home −70 % | Home < 2 MB en móvil | Peso total en DevTools |
| 5 | Preguntas frecuentes + ampliar `/nosotros` y `/contacto` (C2, C4) | Requiere tus textos | Contenido, IA | Páginas > 300 palabras | Consultas long-tail en Search Console |
| 6 | Search Console: verificar el dominio, enviar el sitemap, inspeccionar URLs | 15 min | Datos reales para las próximas auditorías | Sitemap "Correcto", páginas indexadas | Cobertura e impresiones |
| 7 | API key de PageSpeed (`/seo setup` → Google) | 10 min | Lighthouse y CrUX en la próxima auditoría | PSI responde sin error de cuota | — |

Con 1–5 resueltos, el puntaje estimado sube a **~84**.

---

## 7. Archivos de esta versión

- `crawl-v3.json` — datos on-page por URL del sitio publicado
- `perf-v3.json` — rendimiento de laboratorio (primera corrida; las corridas 2 y 3 están resumidas en §4)
- `agentic-v3.json` — chequeo de preparación para agentes IA

*Auditoría generada con la skill claude-seo v2.4.2 (AgriciDaniel, MIT) por Claude Opus 5.5 (Anthropic) vía Claude Code.*
