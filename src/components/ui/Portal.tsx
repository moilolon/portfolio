'use client';

import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useIsClient } from '@/lib/use-is-client';

interface PortalProps {
  children: ReactNode;
}

// Draws its children at the end of the page, over everything else, and only in the browser
export default function Portal({ children }: PortalProps) {
  return useIsClient() ? createPortal(children, document.body) : null;
}
