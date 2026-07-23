"use client";

import { SettingsProvider } from '@/app/context/SettingsContext';
import { ErrorBoundary } from '@/components/error-boundary';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary>
      <SettingsProvider>{children}</SettingsProvider>
    </ErrorBoundary>
  );
}
