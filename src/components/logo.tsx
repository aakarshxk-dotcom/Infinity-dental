'use client'

import Image from 'next/image'
import { motion } from 'framer-motion'

/**
 * Reusable Logo component for INFINITY INDIA Dental
 *
 * Features:
 * - Responsive sizing (sm/md/lg/xl/custom)
 * - Dark & light mode compatibility
 * - Fade-in animation on mount
 * - Subtle hover effect option
 * - Full (logo+text) or icon-only variants
 * - Maintains aspect ratio
 */

type LogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'
type LogoVariant = 'full' | 'icon'

interface LogoProps {
  /** Size preset */
  size?: LogoSize
  /** Show logo + text or icon only */
  variant?: LogoVariant
  /** Enable hover animation */
  hoverable?: boolean
  /** Enable fade-in animation on mount */
  animate?: boolean
  /** Click handler */
  onClick?: () => void
  /** Additional CSS classes */
  className?: string
}

const sizeMap: Record<LogoSize, { img: number; text: string; sub: string; gap: string }> = {
  xs: { img: 24, text: 'text-sm', sub: 'text-[8px]', gap: 'gap-1.5' },
  sm: { img: 32, text: 'text-base', sub: 'text-[9px]', gap: 'gap-2' },
  md: { img: 40, text: 'text-xl', sub: 'text-[10px]', gap: 'gap-2' },
  lg: { img: 48, text: 'text-2xl', sub: 'text-xs', gap: 'gap-2.5' },
  xl: { img: 64, text: 'text-3xl', sub: 'text-sm', gap: 'gap-3' },
}

export default function Logo({
  size = 'md',
  variant = 'full',
  hoverable = false,
  animate = true,
  onClick,
  className = '',
}: LogoProps) {
  const s = sizeMap[size]

  const logoElement = (
    <>
      {/* Logo Image */}
      <div className="relative flex items-center justify-center shrink-0">
        <Image
          src="/images/logo.png"
          alt="INFINITY INDIA Dental Logo"
          width={s.img}
          height={s.img}
          className="rounded-lg object-contain"
          style={{ maxWidth: s.img, maxHeight: s.img }}
          priority={size === 'md' || size === 'lg' || size === 'xl'}
        />
        {/* Subtle glow behind logo in dark mode */}
        <div
          className="absolute inset-0 rounded-lg opacity-0 dark:opacity-40 blur-md pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(0,229,255,0.25) 0%, transparent 70%)' }}
        />
      </div>

      {/* Brand Text */}
      {variant === 'full' && (
        <div className={`flex items-baseline ${s.gap}`}>
          <span
            className={`${s.text} font-bold tracking-wider gradient-text leading-none`}
          >
            INFINITY
          </span>
          <span
            className={`hidden sm:inline ${s.sub} text-muted-foreground font-medium tracking-widest uppercase leading-none`}
          >
            INDIA
          </span>
        </div>
      )}
    </>
  )

  // Without animation (for SSR-safe places)
  if (!animate) {
    return (
      <div
        className={`flex items-center ${s.gap} ${hoverable ? 'cursor-pointer transition-transform duration-200 hover:scale-105' : ''} ${onClick ? 'cursor-pointer' : ''} ${className}`}
        onClick={onClick}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
      >
        {logoElement}
      </div>
    )
  }

  // With fade-in animation
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      whileHover={hoverable ? { scale: 1.05 } : undefined}
      whileTap={hoverable ? { scale: 0.98 } : undefined}
      className={`flex items-center ${s.gap} ${onClick ? 'cursor-pointer' : ''} ${className}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      {logoElement}
    </motion.div>
  )
}

/**
 * Standalone logo image only (no text, no animation)
 * For use in favicons, avatars, chatbot icons, etc.
 */
export function LogoIcon({
  size = 32,
  className = '',
  rounded = 'rounded-lg',
}: {
  size?: number
  className?: string
  rounded?: string
}) {
  return (
    <Image
      src="/images/logo.png"
      alt="INFINITY INDIA Dental Logo"
      width={size}
      height={size}
      className={`object-contain ${rounded} ${className}`}
      priority={size >= 40}
    />
  )
}
