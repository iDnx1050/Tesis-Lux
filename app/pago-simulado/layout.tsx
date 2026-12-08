import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { paymentMode } from '@/lib/payment-mode'

export const metadata: Metadata = {
  title: 'Pago simulado (demostración)',
  robots: { index: false, follow: false },
}

// La maqueta solo existe en modo `mock`. Con el pago real activo la ruta
// responde 404: no queda un formulario de tarjeta propio publicado.
export default function PagoSimuladoLayout({ children }: { children: React.ReactNode }) {
  if (paymentMode() !== 'mock') notFound()
  return children
}
