import { createContext, useContext } from 'react';

/** Anything that can take keyboard focus (an element, or an action that focuses one). */
export interface Focusable {
  focus(options?: FocusOptions): void;
}

export interface ShellApi {
  /**
   * Called from the side panel when an action shows its result in the main
   * content (e.g. "Kaynakta göster"). On narrow screens the side panel is a
   * modal drawer that would cover the result, so it is closed and focus is
   * handed to `target` once it has closed. When the panel is docked this
   * does nothing: the main content is already visible.
   */
  leaveInspector(target: Focusable): void;
}

export const ShellContext = createContext<ShellApi>({ leaveInspector: () => {} });

export const useShell = (): ShellApi => useContext(ShellContext);
