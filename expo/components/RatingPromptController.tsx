import React, { useEffect, useState } from 'react';
import { RatingPrompt } from './RatingPrompt';

// Minimal event system without Node 'events'
let subscribers: Array<(resolve: (v: 'rate'|'later'|'never') => void) => void> = [];

export function showRatingFallback(): Promise<'rate'|'later'|'never'> {
  return new Promise((resolve) => {
    subscribers.forEach((cb) => cb(resolve));
  });
}

export function RatingPromptHost() {
  const [visible, setVisible] = useState(false);
  const [resolver, setResolver] = useState<((v: 'rate'|'later'|'never') => void) | null>(null);

  useEffect(() => {
    const open = (res: (v: 'rate'|'later'|'never') => void) => {
      setResolver(() => res);
      setVisible(true);
    };
    subscribers.push(open);
    return () => {
      subscribers = subscribers.filter((s) => s !== open);
    };
  }, []);

  if (!visible) return null;

  return (
    <RatingPrompt
      visible={visible}
      onClose={() => setVisible(false)}
      onChoice={(choice) => {
        try { resolver?.(choice); } catch {}
        setVisible(false);
        setResolver(null);
      }}
    />
  );
}
