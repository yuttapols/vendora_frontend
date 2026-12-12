import { createContext, useContext } from 'react';

export interface Crumb {
  label: string;
  /** Left out for the current page. */
  to?: string;
  /** One line about the page, shown below its title. */
  about?: string;
}

/** Top bar, page and footer share their edges, also on a very wide screen. */
export const pageWidth = 'mx-auto w-full max-w-[104rem]';

/** Where the current page is, from the menu; the last crumb is the page itself. */
export const CrumbsContext = createContext<Crumb[]>([]);
export const useCrumbs = () => useContext(CrumbsContext);

/** True while the sidebar shows icons only, so a section must list its own pages. */
export const RailContext = createContext(false);
export const useRail = () => useContext(RailContext);
