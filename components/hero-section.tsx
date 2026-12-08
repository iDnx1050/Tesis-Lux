'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion'
import { ArrowDown, Sparkles, CalendarCheck } from 'lucide-react'
import { GoldParticles } from './gold-particles'

/**
 * true cuando conviene empezar a descargar el video del hero: después del
 * evento `load` y en un momento ocioso. Nunca con movimiento reducido ni con
 * ahorro de datos activado (queda el poster).
 */
function useDeferredVideo(reducedMotion: boolean): boolean {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (reducedMotion) return
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (conn?.saveData) return

    let idleId: number | undefined
    let timeoutId: ReturnType<typeof setTimeout> | undefined
    const start = () => {
      if ('requestIdleCallback' in window) {
        idleId = window.requestIdleCallback(() => setReady(true), { timeout: 2000 })
      } else {
        timeoutId = setTimeout(() => setReady(true), 300)
      }
    }

    if (document.readyState === 'complete') start()
    else window.addEventListener('load', start, { once: true })

    return () => {
      window.removeEventListener('load', start)
      if (idleId !== undefined) window.cancelIdleCallback(idleId)
      if (timeoutId !== undefined) clearTimeout(timeoutId)
    }
  }, [reducedMotion])

  return ready
}

export function HeroSection() {
  const containerRef = useRef<HTMLDivElement>(null)
  const prefersReducedMotion = useReducedMotion()
  const loadVideo = useDeferredVideo(prefersReducedMotion ?? false)
  const videoRef = useRef<HTMLVideoElement>(null)

  // Un <source> agregado después del montaje no se carga solo: hay que pedir
  // al elemento que vuelva a elegir su recurso.
  useEffect(() => {
    if (loadVideo) videoRef.current?.load()
  }, [loadVideo])

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  })

  const y = useTransform(scrollYProgress, [0, 1], ['0%', prefersReducedMotion ? '0%' : '45%'])
  const opacity = useTransform(scrollYProgress, [0, 0.6], [1, 0])

  // Entrada letra por letra con una animacion CSS (antes GSAP): corre desde el
  // primer frame sin esperar a que hidrate React y evita cargar GSAP en la home.
  // `offset` es la posicion de la primera letra en todo el titulo, para que el
  // escalonado de 25 ms continue entre palabras y lineas.
  const charIn = (index: number) =>
    prefersReducedMotion
      ? undefined
      : `hero-char-in 0.9s cubic-bezier(0.23, 1, 0.32, 1) ${0.4 + index * 0.025}s both`

  const splitText = (text: string, offset: number) => {
    return text.split('').map((char, index) => (
      <span key={index} className="char inline-block" style={{ animation: charIn(offset + index) }}>
        {char === ' ' ? '\u00A0' : char}
      </span>
    ))
  }

  const splitTextGold = (text: string, offset: number) => {
    return text.split('').map((char, index) => (
      <span
        key={index}
        className="char inline-block"
        style={{
          background: 'linear-gradient(135deg, #ffe599 0%, #D4AF37 35%, #FFD700 55%, #e8c84a 100%)',
          backgroundSize: '200% auto',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          filter: 'drop-shadow(0 0 10px rgba(212,175,55,0.7))',
          animation: prefersReducedMotion
            ? 'none'
            : `${charIn(offset + index)}, vip-shine 5s linear infinite, gold-text-glow 1.8s ease-in-out infinite`,
        }}
      >
        {char === ' ' ? '\u00A0' : char}
      </span>
    ))
  }

  return (
    <section
      ref={containerRef}
      className="relative h-[100svh] min-h-[640px] flex items-center justify-center overflow-hidden"
    >
      {/* Background Video/Image with Parallax */}
      <motion.div
        style={{ y, willChange: 'transform' }}
        className="absolute inset-0 z-0"
      >
        {/* Poster local — visible mientras carga el video */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/vedetos/todos.webp')" }}
        />

        {/* Video solo en escritorio: en moviles queda la imagen de fondo de
            arriba. El media del <source> evita la descarga en movil (un
            video oculto solo con `hidden` se seguiria descargando). */}
        {/* El video (5,6 MB) se pide recién cuando la página terminó de
            cargar y el navegador está ocioso: así no compite con el HTML, las
            fuentes y las imágenes del primer pintado. Hasta entonces se ve
            el poster. */}
        <video
          ref={videoRef}
          className="absolute inset-0 hidden h-full w-full object-cover md:block"
          autoPlay
          muted
          loop
          playsInline
          preload="none"
          poster="/vedetos/todos.webp"
        >
          {loadVideo && (
            <source media="(min-width: 768px)" src="/magicmike-desktop.mp4" type="video/mp4" />
          )}
        </video>

        {/* Subtle top fade for navbar readability */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent via-30% to-transparent" />

        {/* Bottom fade — fuses seamlessly with page background */}
        <div className="hero-bottom-fade absolute inset-0" />
      </motion.div>

      {/* Gold Particles — concentrated toward center/text */}
      <GoldParticles count={30} className="z-10" opacityClassName="opacity-80" concentrated />

      {/* Content */}
      <motion.div
        style={{ opacity }}
        className="relative z-20 w-full max-w-5xl mx-auto px-5 sm:px-8 text-center flex flex-col items-center"
      >
        {/* Label */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.7 }}
          className="flex items-center justify-center gap-2.5 mb-6 sm:mb-8"
        >
          <Sparkles className="w-3.5 h-3.5 text-white/70" />
          <span className="text-white/80 font-sans text-[11px] sm:text-sm tracking-[0.32em] uppercase">
            Experiencias Exclusivas
          </span>
          <Sparkles className="w-3.5 h-3.5 text-white/70" />
        </motion.div>

        {/* Main Title */}
        <div className="overflow-hidden mb-2">
          {/* Un solo h1 con dos lineas. El espacio entre ambos <span> evita que
              el texto indexado quede como "Shows queNadie Olvida". */}
          <h1 className="text-[clamp(3rem,12vw,6rem)] font-serif font-bold leading-[0.95] tracking-tight">
            <span
              className="block text-[#F5F5F5]"
              style={{ opacity: prefersReducedMotion ? 1 : undefined }}
            >
              {splitTextGold('Shows', 0)}{splitText(' que', 5)}
            </span>{' '}
            <span
              className="block text-white"
              style={{ opacity: prefersReducedMotion ? 1 : undefined }}
            >
              {splitTextGold('Nadie', 9)}{splitText(' Olvida', 14)}
            </span>
          </h1>
        </div>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.3, duration: 0.7 }}
          className="mt-5 sm:mt-7 text-base sm:text-lg text-white/75 font-sans max-w-lg mx-auto leading-relaxed"
        >
          Los artistas más solicitados de Chile. Agenda tu show privado.
        </motion.p>

        {/* CTA Buttons — mobile first: WhatsApp prominent */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.6, duration: 0.7 }}
          className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 w-full max-w-sm sm:max-w-none"
        >
          {/* Primary: Reservar */}
          <Link href="/vedetos" className="w-full sm:w-auto">
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              className="w-full sm:w-auto flex items-center justify-center gap-2.5 px-8 py-4 bg-[#D4AF37] text-[#0A0A0A] font-sans text-sm tracking-wider uppercase font-semibold rounded-sm min-h-[56px] sm:min-h-[52px] shadow-[0_0_22px_6px_rgba(212,175,55,0.5),0_0_50px_10px_rgba(212,175,55,0.2)] hover:bg-[#E8C34A] transition-colors duration-300"
            >
              <CalendarCheck className="w-5 h-5 flex-shrink-0" />
              <span>Reservar Ahora</span>
            </motion.button>
          </Link>

        </motion.div>

        {/* Trust badges — social proof for ads traffic */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2, duration: 0.6 }}
          className="mt-6 flex items-center justify-center gap-4 sm:gap-6"
        >
          {[
            { value: '500+', label: 'Eventos' },
            { value: '4.9★', label: 'Calificación' },
            { value: '100%', label: 'Discreto' },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <p className="text-white font-serif text-base sm:text-lg font-bold leading-none">{stat.value}</p>
              <p className="text-[#b3acc4] font-sans text-[10px] sm:text-xs tracking-wider uppercase mt-0.5">{stat.label}</p>
            </div>
          ))}
        </motion.div>
      </motion.div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.4, duration: 0.7 }}
        className="absolute bottom-6 sm:bottom-10 left-1/2 -translate-x-1/2 z-20"
      >
        <motion.div
          animate={prefersReducedMotion ? {} : { y: [0, 8, 0] }}
          transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
          className="flex flex-col items-center gap-1.5"
        >
          <span className="text-[#b3acc4] font-sans text-[10px] tracking-widest uppercase">
            Desliza
          </span>
          <ArrowDown className="w-4 h-4 text-white/70" />
        </motion.div>
      </motion.div>
    </section>
  )
}
