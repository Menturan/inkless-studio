import { createContext, useContext, useState } from 'react';

/** Lets a host replace the detection (the prototype's "simulate home-screen app" switch). */
export const StandaloneOverride = createContext<boolean | null>(null);

interface StandaloneNavigator extends Navigator {
  /** Only iOS Safari defines this. */
  standalone?: boolean;
}

function detectStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as StandaloneNavigator).standalone === true
  );
}

/** Does the app run as an installed home-screen app, not in a browser tab? */
export function useIsStandalone(): boolean {
  const override = useContext(StandaloneOverride);
  const [detected] = useState(detectStandalone);
  return override ?? detected;
}
