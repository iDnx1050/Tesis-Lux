// Modo de pago del checkout.
//
//   mock   (por defecto) → el botón "Pagar" lleva a /pago-simulado, una maqueta
//                          del formulario de pago para la demostración de la
//                          tesis. No se llama a Transbank ni se guarda nada.
//   webpay               → flujo real de Webpay Plus (lib/webpay.ts), en el
//                          ambiente que indique TRANSBANK_ENV.
//
// Es NEXT_PUBLIC_ porque lo lee el botón de pago en el navegador; no es secreto.
// OJO: Next.js incrusta las NEXT_PUBLIC_* al compilar. Cambiar la variable en el
// hosting no tiene efecto hasta el siguiente build. Para cobrar de verdad en
// producción hay que compilar con NEXT_PUBLIC_PAYMENT_MODE=webpay.
export type PaymentMode = 'mock' | 'webpay'

export function paymentMode(): PaymentMode {
  return process.env.NEXT_PUBLIC_PAYMENT_MODE === 'webpay' ? 'webpay' : 'mock'
}

/** Clave de sessionStorage con el resumen que muestra la maqueta. */
export const MOCK_PAYMENT_KEY = 'lux:pago-simulado'

/** Solo lo que se muestra en pantalla: sin datos de contacto de la clienta. */
export interface MockPayment {
  amount: number
  buyOrder: string
  description: string
  /** Ruta del checkout (con su query) para el botón "volver al comercio". */
  returnTo: string
}

/**
 * Lee el resumen guardado en sessionStorage. Devuelve null si falta o si tiene
 * otra forma (un valor viejo o editado a mano no debe tumbar la página).
 */
export function parseMockPayment(raw: string | null): MockPayment | null {
  if (!raw) return null
  try {
    const v = JSON.parse(raw) as Partial<MockPayment> | null
    if (
      v &&
      typeof v.amount === 'number' &&
      Number.isFinite(v.amount) &&
      typeof v.buyOrder === 'string' &&
      typeof v.description === 'string' &&
      typeof v.returnTo === 'string'
    ) {
      return { amount: v.amount, buyOrder: v.buyOrder, description: v.description, returnTo: v.returnTo }
    }
  } catch {
    // JSON inválido: se trata como "no hay pago en curso".
  }
  return null
}

/** Solo rutas del propio checkout: `/checkout` o `/checkout?...`. */
export function safeReturnTo(path: string | undefined): string {
  return path && /^\/checkout(\?|$)/.test(path) ? path : '/'
}
