 'use client';

import { motion, useReducedMotion } from 'motion/react';

export function Reveal({
  children,
  className,
  delay = 0,
  y = 12,
  testId,
  style,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  testId?: string;
  style?: React.CSSProperties;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      style={style}
      data-testid={testId}
      initial={{ opacity: 0, y: reduced ? 0 : y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: reduced ? 0 : 0.22, delay: reduced ? 0 : delay, ease: [0, 0, 0.2, 1] }}
    >
      {children}
    </motion.div>
  );
}
