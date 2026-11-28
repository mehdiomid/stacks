import { createContext, useContext } from 'react';

export interface ToastAction {
  label: string;
  run: () => void;
}

export interface AppActions {
  /** A short message at the bottom. With an action (like Undo), it stays a little longer and shows a button. */
  toast: (message: string, action?: ToastAction) => void;
  /** Opens Settings, optionally with a message at the top (for example, "Add your API key"). */
  openSettings: (notice?: string) => void;
}

export const AppContext = createContext<AppActions>({ toast: () => {}, openSettings: () => {} });
export const useApp = () => useContext(AppContext);
