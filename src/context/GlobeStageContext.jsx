import { createContext, useContext } from 'react';

export const GlobeStageContext = createContext(null);

export function useGlobeStage() {
  const ctx = useContext(GlobeStageContext);
  if (!ctx) {
    throw new Error('useGlobeStage must be used inside GlobeStageContext');
  }
  return ctx;
}
