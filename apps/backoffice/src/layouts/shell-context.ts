import { createContext, useContext } from 'react';

export interface Crumb {
  label: string;
  /** Left out for the current page. */
  to?: string;
}

/** Where the current page is, from the menu; the last crumb is the page itself. */
export const CrumbsContext = createContext<Crumb[]>([]);
export const useCrumbs = () => useContext(CrumbsContext);

/** True while the sidebar shows icons only, so a section must list its own pages. */
export const RailContext = createContext(false);
export const useRail = () => useContext(RailContext);
