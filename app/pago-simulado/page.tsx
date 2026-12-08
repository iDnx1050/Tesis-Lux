'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ChevronDown, ChevronRight, CreditCard, FlaskConical, HelpCircle, Lock, QrCode,
  ShieldCheck, Smartphone, Store, Timer,
} from 'lucide-react'
import { MOCK_PAYMENT_KEY, parseMockPayment, safeReturnTo, type MockPayment } from '@/lib/payment-mode'

// Maqueta del formulario de pago para la demostración de la tesis. Sigue la
// estructura de Webpay Plus: panel de la compra a la izquierda, y a la derecha
// los medios de pago como opciones desplegables con icono (tarjetas, billetera
// digital), datos de la tarjeta con detección de marca, cuotas y botón de pago.
// Es una página propia del sitio: no se conecta con Transbank, no envía ni
// guarda lo que se escriba, y el flujo termina aquí.

const clp = (n: number) => `$${n.toLocaleString('es-CL')}`
const MAGENTA = '#d5006c'

type Method = 'tarjetas' | 'billetera'
type Stage = 'form' | 'processing' | 'done'

const BRANDS = [
  { id: 'visa', label: 'VISA', test: /^4/, color: '#1a1f71' },
  { id: 'mastercard', label: 'Mastercard', test: /^(5[1-5]|2[2-7])/, color: '#eb001b' },
  { id: 'amex', label: 'AMEX', test: /^3[47]/, color: '#2e77bb' },
  { id: 'redcompra', label: 'Débito', test: /^6/, color: '#d5006c' },
] as const

const INSTALLMENTS = ['Sin cuotas', '2 cuotas', '3 cuotas', '6 cuotas', '12 cuotas']

export default function PagoSimuladoPage() {
  const [payment, setPayment] = useState<MockPayment | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [method, setMethod] = useState<Method | null>('tarjetas')
  const [card, setCard] = useState('')
  const [expiry, setExpiry] = useState('')
  const [cvv, setCvv] = useState('')
  const [installments, setInstallments] = useState(INSTALLMENTS[0])
  const [stage, setStage] = useState<Stage>('form')
  const [seconds, setSeconds] = useState(10 * 60)

  useEffect(() => {
    try {
      setPayment(parseMockPayment(sessionStorage.getItem(MOCK_PAYMENT_KEY)))
    } catch {
      // sessionStorage bloqueado: se muestra el aviso de "no hay un pago en curso".
    }
    setLoaded(true)
  }, [])

  // Cuenta regresiva como la del formulario real (solo visual). Se detiene en
  // 00:00 y entonces se bloquea el pago.
  const timeUp = seconds === 0
  useEffect(() => {
    if (stage !== 'form' || timeUp) return
    const t = setInterval(() => setSeconds((s) => (s > 0 ? s - 1 : 0)), 1000)
    return () => clearInterval(t)
  }, [stage, timeUp])

  // Temporizador de "Procesando…": se limpia si la página se desmonta.
  const processingTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => {
    if (processingTimer.current) clearTimeout(processingTimer.current)
  }, [])

  const digits = card.replace(/\D/g, '')
  const brand = BRANDS.find((b) => b.test.test(digits)) ?? null
  // AMEX tiene 15 dígitos y CVV de 4; el resto, 16 y 3.
  const isAmex = brand?.id === 'amex'
  const month = Number(expiry.slice(0, 2))
  const cardComplete =
    digits.length === (isAmex ? 15 : 16) &&
    /^\d{2}\/\d{2}$/.test(expiry) &&
    month >= 1 &&
    month <= 12 &&
    cvv.length === (isAmex ? 4 : 3)

  const onCard = (v: string) => {
    const d = v.replace(/\D/g, '')
    const max = /^3[47]/.test(d) ? 15 : 16
    setCard(d.slice(0, max).replace(/(.{4})(?=.)/g, '$1 '))
  }

  // Si cambia de AMEX a otra marca (o al revés), el largo del CVV cambia: se
  // limpia para no dejar un CVV oculto que ya no es válido.
  useEffect(() => {
    setCvv('')
  }, [isAmex])
  const onExpiry = (v: string) => {
    const d = v.replace(/\D/g, '').slice(0, 4)
    setExpiry(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d)
  }

  const pay = (e: React.FormEvent) => {
    e.preventDefault()
    if (!cardComplete || timeUp) return
    // Nada sale del navegador: se borra lo escrito, también el resumen guardado,
    // y se muestra el cierre.
    setCard('')
    setExpiry('')
    setCvv('')
    try {
      sessionStorage.removeItem(MOCK_PAYMENT_KEY)
    } catch {
      // Sin acceso a sessionStorage: no hay nada que borrar.
    }
    setStage('processing')
    processingTimer.current = setTimeout(() => setStage('done'), 1800)
  }

  const returnTo = safeReturnTo(payment?.returnTo)
  const mmss = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`

  return (
    <main className="flex min-h-screen flex-col bg-[#f4f4f7] font-sans text-[#2b2b33]">
      {/* Aviso permanente: esto no es Transbank */}
      <div role="note" className="bg-[#2b2b33] px-4 py-2 text-white">
        <p className="mx-auto flex max-w-5xl items-center justify-center gap-2 text-center text-xs leading-snug">
          <FlaskConical className="h-3.5 w-3.5 flex-shrink-0" />
          <span>
            Simulación académica (tesis). Esta página <strong>no es Transbank</strong>, no realiza
            cobros y no guarda datos. No ingreses una tarjeta real.
          </span>
        </p>
      </div>

      {/* Cabecera */}
      <header className="border-b border-black/10 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3.5">
          <div className="flex items-baseline gap-2">
            <span className="text-[26px] font-extrabold lowercase leading-none tracking-tight" style={{ color: MAGENTA }}>
              webpay
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs text-black/50">
            <span className="hidden items-center gap-1.5 sm:flex">
              <HelpCircle className="h-3.5 w-3.5" /> Ayuda
            </span>
            <span className="flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" /> Conexión de demostración
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-5xl flex-1 px-5 py-8">
        {!loaded ? null : !payment ? (
          <div className="mx-auto max-w-md rounded-lg bg-white p-8 text-center shadow-sm">
            <h1 className="font-sans text-lg font-bold">No hay un pago en curso</h1>
            <p className="mt-2 text-sm text-black/60">
              Esta maqueta se abre desde el botón de pago de una reserva.
            </p>
            <Link href="/" className="mt-6 inline-block rounded-full px-6 py-2.5 text-sm font-semibold text-white" style={{ background: MAGENTA }}>
              Volver al sitio
            </Link>
          </div>
        ) : (
          <div className="grid items-start gap-6 md:grid-cols-[300px_1fr]">
            {/* Panel de la compra */}
            <aside
              className="overflow-hidden rounded-xl text-white shadow-sm"
              style={{ background: 'linear-gradient(160deg, #6b1a6b 0%, #4a1259 55%, #2f0d45 100%)' }}
            >
              <div className="p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15">
                    <Store className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-[11px] text-white/65">Estás pagando en:</p>
                    <p className="text-sm font-bold">Luxx Producciones</p>
                  </div>
                </div>

                <div className="my-5 h-px bg-white/15" />

                <p className="text-[11px] text-white/65">Monto a pagar:</p>
                <p className="mt-0.5 text-[32px] font-extrabold leading-tight tracking-tight">
                  {clp(payment.amount)}
                </p>

                <dl className="mt-5 space-y-3 text-sm">
                  <div>
                    <dt className="text-[11px] text-white/65">Orden de compra</dt>
                    <dd className="font-mono text-[13px]">{payment.buyOrder}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-white/65">Detalle</dt>
                    <dd className="text-[13px] leading-snug text-white/90">{payment.description}</dd>
                  </div>
                </dl>
              </div>

              {stage === 'form' && (
                <div className="flex items-center gap-2 bg-black/25 px-6 py-3 text-xs text-white/80">
                  <Timer className="h-3.5 w-3.5" />
                  Tiempo restante: <span className="font-mono font-semibold text-white">{mmss}</span>
                </div>
              )}
            </aside>

            {/* Medios de pago / cierre */}
            <section className="rounded-xl bg-white p-6 shadow-sm sm:p-8">
              {stage === 'processing' ? (
                <div className="flex flex-col items-center py-14 text-center" aria-live="polite">
                  <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-black/10" style={{ borderTopColor: MAGENTA }} />
                  <p className="mt-5 text-sm font-semibold">Procesando tu pago…</p>
                  <p className="mt-1 text-xs text-black/50">No cierres ni recargues esta ventana.</p>
                </div>
              ) : stage === 'done' ? (
                <div className="py-6 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full" style={{ background: 'rgba(213,0,108,0.1)' }}>
                    <FlaskConical className="h-6 w-6" style={{ color: MAGENTA }} />
                  </div>
                  <h1 className="mt-5 font-sans text-xl font-bold">Fin de la simulación</h1>
                  <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-black/60">
                    Hasta aquí llega la demostración. En el sistema real, en este punto Webpay
                    autoriza el pago con el banco y devuelve a la clienta al sitio con el
                    comprobante. No se realizó ningún cobro ni se registró una reserva.
                  </p>
                  <Link
                    href={returnTo}
                    className="mt-7 inline-block rounded-full px-6 py-2.5 text-sm font-semibold text-white"
                    style={{ background: MAGENTA }}
                  >
                    Volver al comercio
                  </Link>
                </div>
              ) : (
                <>
                  <h1 className="font-sans text-lg font-bold">Selecciona tu medio de pago:</h1>

                  <div className="mt-5 space-y-3">
                    {/* ── Tarjetas ── */}
                    <MethodOption
                      open={method === 'tarjetas'}
                      onToggle={() => setMethod(method === 'tarjetas' ? null : 'tarjetas')}
                      icon={<CreditCard className="h-5 w-5" />}
                      title="Tarjetas"
                      subtitle="Crédito, Débito, Prepago"
                      trailing={
                        <span className="hidden items-center gap-1 sm:flex">
                          {BRANDS.slice(0, 3).map((b) => (
                            <BrandBadge key={b.id} label={b.label} color={b.color} />
                          ))}
                        </span>
                      }
                    >
                      <form onSubmit={pay} autoComplete="off" noValidate>
                        <p className="text-sm font-semibold">Ingresa los datos de tu tarjeta</p>
                        <p className="mt-0.5 text-xs text-black/50">
                          Campos de demostración: lo que escribas no se envía ni se guarda.
                        </p>

                        <div className="mt-4 space-y-4">
                          <Field
                            id="card"
                            label="Número de tarjeta"
                            value={card}
                            onChange={onCard}
                            placeholder="XXXX XXXX XXXX XXXX"
                            adornment={
                              brand ? (
                                <BrandBadge label={brand.label} color={brand.color} />
                              ) : (
                                <CreditCard className="h-4 w-4 text-black/30" />
                              )
                            }
                          />
                          <div className="grid grid-cols-2 gap-4">
                            <Field id="expiry" label="Fecha de expiración" value={expiry} onChange={onExpiry} placeholder="MM/AA" />
                            <Field
                              id="cvv"
                              label="Código de seguridad (CVV)"
                              value={cvv}
                              onChange={(v) => setCvv(v.replace(/\D/g, '').slice(0, isAmex ? 4 : 3))}
                              placeholder={isAmex ? '1234' : '123'}
                              type="password"
                              adornment={<HelpCircle className="h-4 w-4 text-black/30" />}
                            />
                          </div>

                          <div>
                            <label htmlFor="cuotas" className="mb-1.5 block text-xs font-semibold text-black/65">
                              Cuotas
                            </label>
                            <div className="relative">
                              <select
                                id="cuotas"
                                value={installments}
                                onChange={(e) => setInstallments(e.target.value)}
                                className="w-full appearance-none rounded-md border border-black/20 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#d5006c] focus:ring-2 focus:ring-[#d5006c]/20"
                              >
                                {INSTALLMENTS.map((i) => (
                                  <option key={i}>{i}</option>
                                ))}
                              </select>
                              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black/40" />
                            </div>
                          </div>
                        </div>

                        {timeUp && (
                          <p role="alert" className="mt-5 rounded-md bg-red-50 px-3 py-2 text-center text-xs font-semibold text-red-700">
                            Tiempo agotado. Vuelve al comercio para iniciar el pago de nuevo.
                          </p>
                        )}
                        <button
                          type="submit"
                          disabled={!cardComplete || timeUp}
                          className="mt-6 w-full rounded-full px-4 py-3.5 text-sm font-bold text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
                          style={{ background: MAGENTA }}
                        >
                          Pagar {clp(payment.amount)}
                        </button>
                      </form>
                    </MethodOption>

                    {/* ── Billetera digital ── */}
                    <MethodOption
                      open={method === 'billetera'}
                      onToggle={() => setMethod(method === 'billetera' ? null : 'billetera')}
                      icon={<Smartphone className="h-5 w-5" />}
                      title="Billetera digital"
                      subtitle="Paga con la app de tu teléfono"
                    >
                      <div className="flex flex-col items-center gap-3 py-4 text-center sm:flex-row sm:text-left">
                        <span className="flex h-24 w-24 flex-shrink-0 items-center justify-center rounded-lg border border-dashed border-black/25 text-black/35">
                          <QrCode className="h-12 w-12" />
                        </span>
                        <p className="text-sm leading-relaxed text-black/60">
                          En el formulario real aquí aparece un código QR para pagar desde la
                          aplicación. Este medio no está disponible en la simulación: usa
                          <strong className="text-black/75"> Tarjetas</strong>.
                        </p>
                      </div>
                    </MethodOption>
                  </div>

                  <div className="mt-6 flex flex-col items-center gap-3 border-t border-black/10 pt-5 sm:flex-row sm:justify-between">
                    <Link href={returnTo} className="text-sm font-semibold underline" style={{ color: MAGENTA }}>
                      Anular compra y volver
                    </Link>
                    <span className="flex items-center gap-1.5 text-[11px] text-black/45">
                      <ShieldCheck className="h-3.5 w-3.5" /> Maqueta sin conexión a bancos ni a Transbank
                    </span>
                  </div>
                </>
              )}
            </section>
          </div>
        )}
      </div>

      <footer className="border-t border-black/10 bg-white px-5 py-4 text-center text-[11px] text-black/45">
        Demostración para tesis · Luxx Producciones · Sin relación con Transbank S.A.
      </footer>
    </main>
  )
}

/** Opción de medio de pago: fila con icono que despliega su contenido. */
function MethodOption({
  open, onToggle, icon, title, subtitle, trailing, children,
}: {
  open: boolean
  onToggle: () => void
  icon: React.ReactNode
  title: string
  subtitle: string
  trailing?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div
      className={`rounded-lg border transition-colors ${
        open ? 'border-[#d5006c] shadow-[0_0_0_1px_#d5006c]' : 'border-black/15 hover:border-black/30'
      }`}
    >
      <button type="button" aria-expanded={open} onClick={onToggle} className="flex w-full items-center gap-4 px-4 py-4 text-left">
        <span
          className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full ${
            open ? 'bg-[#d5006c] text-white' : 'bg-[#f4f4f7] text-[#6b1a6b]'
          }`}
        >
          {icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold">{title}</span>
          <span className="block text-xs text-black/55">{subtitle}</span>
        </span>
        {trailing}
        {open ? (
          <ChevronDown className="h-4 w-4 flex-shrink-0 text-black/45" />
        ) : (
          <ChevronRight className="h-4 w-4 flex-shrink-0 text-black/45" />
        )}
      </button>
      {open && <div className="border-t border-black/10 px-4 pb-5 pt-4">{children}</div>}
    </div>
  )
}

/** Distintivo de marca dibujado con texto: no usa logotipos oficiales. */
function BrandBadge({ label, color }: { label: string; color: string }) {
  return (
    <span
      className="rounded border bg-white px-1.5 py-0.5 text-[9px] font-extrabold uppercase italic leading-none tracking-wide"
      style={{ color, borderColor: 'rgba(0,0,0,0.15)' }}
    >
      {label}
    </span>
  )
}

function Field({
  id, label, value, onChange, placeholder, adornment, type = 'text',
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  placeholder: string
  adornment?: React.ReactNode
  type?: 'text' | 'password'
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-black/65">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={type}
          // Sin `name` ni autocompletado: el navegador no ofrece tarjetas guardadas.
          autoComplete="off"
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-md border border-black/20 bg-white px-3 py-2.5 pr-20 text-sm tracking-wide outline-none placeholder:text-black/30 focus:border-[#d5006c] focus:ring-2 focus:ring-[#d5006c]/20"
        />
        {adornment && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">{adornment}</span>
        )}
      </div>
    </div>
  )
}
