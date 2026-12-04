// Local type surface for the host-provided @kirocrew/app-sdk.
//
// The SDK is NOT installed in this package: the Kiro Crew dashboard provides
// it (and React) at runtime through its import map, and the Vite build marks
// it external. These declarations mirror the real SDK's published signatures
// so the app typechecks in CI, and they were corrected against the host
// implementation (useNotify and useNavBadge RETURN functions).
declare module '@kirocrew/app-sdk' {
  export interface AppApiClient {
    get<T = unknown>(path: string, init?: RequestInit): Promise<T>;
    post<T = unknown>(path: string, body?: unknown, init?: RequestInit): Promise<T>;
    raw(path: string, init?: RequestInit): Promise<Response>;
  }
  export function useAppApi(): AppApiClient;
  export function useAppEvents(
    event: string,
    onEvent: (event: { type: string; payload?: unknown }) => void,
  ): void;
  export function useTheme(): { mode: string };
  export function useNotify(): (message: string, opts?: { type?: 'info' | 'success' | 'error' }) => void;
  export function useNavBadge(): (count: number) => void;
  export function useChatLauncher(): { open: (prompt: string) => void };
}

declare module '@kirocrew/app-sdk/ui' {
  import type { ReactNode } from 'react';
  export function PageHeader(props: { title: string; subtitle?: string }): ReactNode;
  export function StatCard(props: { label: string; value: string | number }): ReactNode;
  export function Card(props: { children: ReactNode }): ReactNode;
  export function CardTitle(props: { children: ReactNode }): ReactNode;
  export function Btn(props: { children: ReactNode; onClick?: () => void }): ReactNode;
  export function Badge(props: { children: ReactNode; tone?: string }): ReactNode;
  export function EmptyState(props: { title: string; hint?: string }): ReactNode;
  export function Input(props: { value: string; onChange: (value: string) => void; placeholder?: string }): ReactNode;
}
