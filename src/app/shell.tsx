/**
 * The platform shell with what only its web version takes, widened in one
 * place (see `../ui-gaps.tsx`): the contract's `SudobilityAppWithFirebaseAuth`
 * leaves out the web shell's `baseUrl`, `testMode` and `RouterWrapper`, which
 * React Native's shell does not have.
 */
import type { ComponentType, ReactNode } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { SudobilityAppWithFirebaseAuth as ContractApp } from '@sudobility/ui/building_blocks/firebase';
import type { PropsOf } from '../ui-gaps';

/** What only the web `SudobilityAppWithFirebaseAuth` takes. */
export interface WebAppShellProps {
  /** Base URL for the built-in web `ApiProvider`. */
  baseUrl?: string;
  /** Sandbox mode for the built-in web `ApiProvider`. */
  testMode?: boolean;
  /**
   * Router around the app. Defaults to `BrowserRouter`; pass a fragment
   * wrapper to nest inside an existing router.
   */
  RouterWrapper?: ComponentType<{ children: ReactNode }>;
}

/** The contract shell's props: the ones both platforms take. */
export type ShellProps = PropsOf<typeof ContractApp>;

const App = ContractApp as ComponentType<
  PropsOf<typeof ContractApp> & WebAppShellProps
>;

/**
 * The shell with the web-only props passed on web and dropped elsewhere
 * (React Native's shell has no built-in API provider or router).
 */
export function AppShell({
  baseUrl,
  testMode,
  RouterWrapper,
  ...props
}: PropsOf<typeof ContractApp> & WebAppShellProps) {
  const web = UI_PLATFORM === 'web' ? { baseUrl, testMode, RouterWrapper } : {};
  return <App {...props} {...web} />;
}
