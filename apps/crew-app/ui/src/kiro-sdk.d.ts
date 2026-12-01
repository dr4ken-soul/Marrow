declare module '@kirocrew/app-sdk' {
  export function useAppApi(): { get<T = unknown>(path: string): Promise<T> };
  export function useAppEvents(event: string, onEvent: (event: { type: string; payload?: unknown }) => void): void;
  export function useTheme(): { mode: string };
  export function useNotify(): { notify(message: string): void };
  export function useNavBadge(count: number): void;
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
