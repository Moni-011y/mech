import React, { useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type HTMLMotionProps,
} from 'framer-motion';

/** Jitter-inspired crisp ease-out curve (smooth deceleration, zero bounce) */
export const JITTER_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const DEFAULT_VIEWPORT = { once: true, amount: 0.15 } as const;

/* -------------------------------------------------------------------------- */
/* 1. FadeIn                                                                  */
/* -------------------------------------------------------------------------- */
interface FadeInProps extends HTMLMotionProps<'div'> {
  delay?: number;
  duration?: number;
  yOffset?: number;
}

export function FadeIn({
  children,
  delay = 0,
  duration = 0.5,
  yOffset = 14,
  className = '',
  ...props
}: FadeInProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={DEFAULT_VIEWPORT}
      transition={{ duration, delay, ease: JITTER_EASE }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. SlideReveal (Mask + Slide)                                              */
/* -------------------------------------------------------------------------- */
interface SlideRevealProps extends HTMLMotionProps<'div'> {
  direction?: 'up' | 'down' | 'left' | 'right';
  delay?: number;
  duration?: number;
}

export function SlideReveal({
  children,
  direction = 'up',
  delay = 0,
  duration = 0.55,
  className = '',
  ...props
}: SlideRevealProps) {
  const offset = 24;
  const initialPos =
    direction === 'up'
      ? { y: offset, x: 0 }
      : direction === 'down'
        ? { y: -offset, x: 0 }
        : direction === 'left'
          ? { x: offset, y: 0 }
          : { x: -offset, y: 0 };

  return (
    <motion.div
      initial={{ opacity: 0, ...initialPos }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={DEFAULT_VIEWPORT}
      transition={{ duration, delay, ease: JITTER_EASE }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. TextReveal (Word-by-Word Masked Stagger + Subtle Blur-to-Focus)         */
/* -------------------------------------------------------------------------- */
interface TextRevealProps {
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
  highlightWords?: string[];
  highlightClassName?: string;
}

export function TextReveal({
  text,
  className = '',
  delay = 0.05,
  stagger = 0.045,
  highlightWords = [],
  highlightClassName = 'text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-cyan-600',
}: TextRevealProps) {
  const words = text.split(' ');

  return (
    <span className={`inline-flex flex-wrap gap-x-[0.26em] gap-y-1 ${className}`}>
      {words.map((word, idx) => {
        const clean = word.replace(/[^a-zA-Z0-9&-]/g, '').toLowerCase();
        const isHighlighted = highlightWords.some((hw) => hw.toLowerCase() === clean);

        return (
          <span key={`${word}-${idx}`} className="inline-block overflow-hidden align-bottom py-0.5">
            <motion.span
              initial={{ opacity: 0, y: '100%', filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: '0%', filter: 'blur(0px)' }}
              transition={{
                duration: 0.55,
                delay: delay + idx * stagger,
                ease: JITTER_EASE,
              }}
              className={`inline-block will-change-transform ${isHighlighted ? highlightClassName : ''}`}
            >
              {word}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. StaggerContainer & StaggerItem                                          */
/* -------------------------------------------------------------------------- */
interface StaggerContainerProps extends HTMLMotionProps<'div'> {
  staggerDelay?: number;
  delayChildren?: number;
}

export function StaggerContainer({
  children,
  staggerDelay = 0.06,
  delayChildren = 0.04,
  className = '',
  ...props
}: StaggerContainerProps) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={DEFAULT_VIEWPORT}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerDelay,
            delayChildren,
          },
        },
      }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
  ...props
}: HTMLMotionProps<'div'>) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 18, scale: 0.98 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.45, ease: JITTER_EASE },
        },
      }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. AnimatedCard (Hover Lift + Optional Subtle 3D Cursor Tilt)              */
/* -------------------------------------------------------------------------- */
interface AnimatedCardProps {
  children: React.ReactNode;
  className?: string;
  enableTilt?: boolean;
  onClick?: () => void;
}

export function AnimatedCard({
  children,
  className = '',
  enableTilt = true,
  onClick,
}: AnimatedCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [3.5, -3.5]), {
    stiffness: 260,
    damping: 24,
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-3.5, 3.5]), {
    stiffness: 260,
    damping: 24,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!enableTilt || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width - 0.5;
    const yPct = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(xPct);
    mouseY.set(yPct);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={enableTilt ? { rotateX, rotateY, transformPerspective: 900 } : undefined}
      whileHover={{ y: -4, transition: { duration: 0.2, ease: JITTER_EASE } }}
      className={`will-change-transform ${className}`}
    >
      {children}
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. MagneticButton (Cursor-Following Magnetic Wrapper)                      */
/* -------------------------------------------------------------------------- */
interface MagneticButtonProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}

export function MagneticButton({
  children,
  className = '',
  strength = 0.22,
}: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const springX = useSpring(x, { stiffness: 320, damping: 22 });
  const springY = useSpring(y, { stiffness: 320, damping: 22 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const offsetX = e.clientX - (rect.left + rect.width / 2);
    const offsetY = e.clientY - (rect.top + rect.height / 2);
    x.set(offsetX * strength);
    y.set(offsetY * strength);
  };

  const handleMouseLeave = () => {
    setHovered(false);
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ x: springX, y: springY }}
      animate={{ scale: hovered ? 1.02 : 1 }}
      transition={{ duration: 0.18, ease: JITTER_EASE }}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. ScrollReveal & SectionTransition                                        */
/* -------------------------------------------------------------------------- */
export function ScrollReveal({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={DEFAULT_VIEWPORT}
      transition={{ duration: 0.55, delay, ease: JITTER_EASE }}
      className={className}
    >
      {children}
    </motion.section>
  );
}

export function SectionTransition({
  children,
  transitionKey,
  className = '',
}: {
  children: React.ReactNode;
  transitionKey: string;
  className?: string;
}) {
  return (
    <motion.div
      key={transitionKey}
      initial={{ opacity: 0, y: 10, filter: 'blur(3px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      exit={{ opacity: 0, y: -8, filter: 'blur(3px)' }}
      transition={{ duration: 0.3, ease: JITTER_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
