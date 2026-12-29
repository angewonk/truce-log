import React from 'react';
import { Flame, Handshake, ShieldAlert, Zap } from 'lucide-react';
import type { IncidentCategory } from '../types';

interface CategoryIconProps {
  category: IncidentCategory;
  className?: string;
}

export function CategoryIcon({ category, className = 'w-4 h-4' }: CategoryIconProps) {
  switch (category) {
    case 'annoy':
      return <Zap className={className} aria-hidden="true" />;
    case 'fight':
      return <Flame className={className} aria-hidden="true" />;
    case 'kill':
      return <ShieldAlert className={className} aria-hidden="true" />;
    case 'truce':
      return <Handshake className={className} aria-hidden="true" />;
  }
}
