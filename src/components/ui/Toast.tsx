'use client';

import { useEffect, useEffectEvent, useState } from 'react';
import Portal from '@/components/ui/Portal';
import ToastMessage from '@/components/ui/ToastMessage';

interface ToastProps {
  message: string;
  type: 'success' | 'error';
  duration?: number;
  onClose: () => void;
}

export default function Toast({ message, type, duration = 3000, onClose }: ToastProps) {
  const [isVisible, setIsVisible] = useState(true);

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

  return (
    <Portal>
      <ToastMessage message={message} type={type} isVisible={isVisible} />
    </Portal>
  );
}
