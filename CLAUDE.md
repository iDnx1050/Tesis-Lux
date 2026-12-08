# Tesis-Lux — estándar de trabajo ("software factory")

Proyecto de tesis: plataforma web (Next.js 16 + TypeScript) de Luxx Producciones.
Este archivo fija el **flujo estándar** que se sigue antes de publicar cada cambio.
La idea es la de una fábrica de software con un pipeline iterativo (estilo SpaceX:
probar rápido y seguido, y no publicar nada que no haya pasado por el ciclo).

## Regla central: se prueba y se audita TODO antes de commitear y pushear

Ningún cambio se commitea ni se pushea sin pasar, en orden, por estas etapas:

1. **Rama** — se trabaja en una rama por tarea (`feat/…`, `fix/…`), nunca en `main`.
2. **Verificación automática** — `npm run verify`, que corre:
   - `npm run typecheck` (`tsc --noEmit`)
   - `npm run build` (`next build` en modo producción)
   - `npm audit --audit-level=high` (dependencias)
   Las tres deben quedar en verde.
3. **Auditoría orquestada** — antes de commitear, se auditan los cambios con
   sesiones de Claude en paralelo (el chat principal actúa de **orquestador**):
   - **Seguridad y privacidad**: OWASP, CSP, manejo de datos personales
     (Ley 21.719), flujo de pago, y que la maqueta de pago no funcione como
     página de phishing ni filtre datos.
   - **Revisión de código**: correctitud, legibilidad y regresiones del diff.
   Cada sesión entrega hallazgos; el orquestador los consolida.
4. **Correcciones** — se resuelven los hallazgos bloqueantes y se vuelve a (2).
5. **Commit y push** — solo cuando (2) está verde y los hallazgos bloqueantes
   están resueltos. El commit describe el cambio y su verificación.

## Comandos

```bash
npm run verify       # gate completo: typecheck + build + audit
npm run typecheck    # solo tipos
npm run build        # solo build de producción
```

## Pagos: modo maqueta vs. Webpay real

- `NEXT_PUBLIC_PAYMENT_MODE=mock` (por defecto): el botón de pago abre
  `/pago-simulado`, una maqueta del formulario de Webpay para la demostración de
  la tesis. No llama a Transbank, no guarda datos y el flujo termina ahí. La
  maqueta **mantiene siempre** el aviso superior de "simulación académica — no es
  Transbank": ese aviso es lo que la separa de una página de phishing y no se
  elimina.
- `NEXT_PUBLIC_PAYMENT_MODE=webpay`: flujo real de Webpay Plus
  (`lib/webpay.ts`), según `TRANSBANK_ENV` (integración o producción). En este
  modo `/pago-simulado` responde 404.
- La variable se incrusta **al compilar**: un deploy de producción que deba
  cobrar tiene que compilarse con `webpay`; cambiarla en el hosting sin
  rebuild no tiene efecto.

## Antes del commit

- No incluir `next-env.d.ts` (cambia según se corra `dev` o `build`) ni
  `AGENTS.md` (lo genera Next.js).

## Pendientes de seguridad (fuera de la rama del pago simulado)

- `lib/get-client-ip.ts`: si falta `IP_HASH_SALT` se usa una sal fija que está
  en el repo público; el hash de IP se puede revertir. Debería fallar en
  producción si falta.
- El repo es público y contiene informes de auditoría y
  `public/.well-known/pentest-auth.txt`; conviene sacarlos.
- `app/privacidad/page.tsx` dice que solo Transbank procesa datos de tarjeta;
  con la maqueta activa conviene aclarar que es una demostración.

## Deuda conocida

- **ESLint roto**: `npm run lint` falla con errores de parseo ("Unexpected token
  interface/as/{") en los `.ts` — el parser de TypeScript no está cableado en la
  config plana (`eslint.config.mjs`). Por eso `verify` no incluye lint todavía.
  Arreglarlo es un pendiente del pipeline.

## Nota

`AGENTS.md` lo regenera `next dev`/`next build`; no es código del proyecto.
