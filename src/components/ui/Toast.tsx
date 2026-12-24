'use client';

import { useEffect, useEffectEvent, useState } from 'react';
import { createPortal } from 'react-dom';
import ToastMessage from '@/components/ui/ToastMessage';
import { useIsClient } from '@/lib/use-is-client';

interface ToastProps {
  message: string;
  type: 'success' | 'error';
  duration?: number;
  onClose: () => void;
}

export default function Toast({ message, type, duration = 3000, onClose }: ToastProps) {
  const [isVisible, setIsVisible] = useState(true);
  const isClient = useIsClient();

  // The latest onClose without restarting the countdown each time the parent re-renders
  const close = useEffectEvent(onClose);

  useEffect(() => {
    let exit: ReturnType<typeof setTimeout>;

    const timer = setTimeout(() => {
      setIsVisible(false);
      exit = setTimeout(close, 300); // Allow time for exit animation
    }, duration);

    return () => {
      clearTimeout(timer);
      clearTimeout(exit);
    };
  }, [duration]);

  if (!isClient) return null;

  return createPortal(
    <ToastMessage message={message} type={type} isVisible={isVisible} />,
    document.body,
  );
}
