import { useSyncExternalStore } from 'react';
import {
  applyAppUpdate,
  dismissAppUpdate,
  getAppUpdateSnapshot,
  subscribeAppUpdate,
} from './appUpdate';

/** The update banner's state: shown while a new version waits and the user has not said "Later". */
export function useAppUpdate(): { visible: boolean; apply: () => void; dismiss: () => void } {
  const { available, dismissed } = useSyncExternalStore(subscribeAppUpdate, getAppUpdateSnapshot);
  return { visible: available && !dismissed, apply: applyAppUpdate, dismiss: dismissAppUpdate };
}
