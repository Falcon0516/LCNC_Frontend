'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface CountdownProps {
  endsAt: number;
  totalSeconds: number;
  size?: 'sm' | 'md' | 'lg';
  onComplete?: () => void;
}

export default function Countdown({ endsAt, totalSeconds, size = 'md', onComplete }: CountdownProps) {
  const [remaining, setRemaining] = useState(0);
  const [fraction, setFraction] = useState(1);

  useEffect(() => {
    const totalMs = totalSeconds * 1000;

    const update = () => {
      const now = Date.now();
      const remainMs = Math.max(0, endsAt - now);
      setRemaining(Math.ceil(remainMs / 1000));
      setFraction(Math.max(0, remainMs / totalMs));

      if (remainMs <= 0 && onComplete) {
        onComplete();
      }
    };

    update();
    const interval = setInterval(update, 200);
    return () => clearInterval(interval);
  }, [endsAt, totalSeconds, onComplete]);

  const sizeClasses = {
    sm: 'w-16 h-16 text-lg',
    md: 'w-24 h-24 text-3xl',
    lg: 'w-36 h-36 text-5xl',
  };

  const strokeWidth = size === 'lg' ? 6 : size === 'md' ? 5 : 4;
  const svgSize = size === 'lg' ? 144 : size === 'md' ? 96 : 64;
  const radius = (svgSize - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - fraction);

  const isUrgent = remaining <= 5;
  const strokeColor = isUrgent ? '#ef4444' : remaining <= 10 ? '#f59e0b' : '#8b5cf6';

  return (
    <div className={`relative flex items-center justify-center ${sizeClasses[size]}`}>
      <svg
        width={svgSize}
        height={svgSize}
        className="absolute -rotate-90"
      >
        {/* Background circle */}
        <circle
          cx={svgSize / 2}
          cy={svgSize / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth={strokeWidth}
        />
        {/* Progress circle */}
        <motion.circle
          cx={svgSize / 2}
          cy={svgSize / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.2s linear, stroke 0.3s ease' }}
        />
      </svg>
      <motion.span
        className={`font-bold tabular-nums ${isUrgent ? 'text-red-400' : 'text-white'}`}
        animate={isUrgent ? { scale: [1, 1.15, 1] } : {}}
        transition={isUrgent ? { repeat: Infinity, duration: 0.6 } : {}}
      >
        {remaining}
      </motion.span>
    </div>
  );
}
