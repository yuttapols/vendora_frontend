import en from '../../../locales/en/catalog.json';
import th from '../../../locales/th/catalog.json';
import i18n from '../../lib/i18n';

// Loaded with the catalog pages only, so the first load of the back office stays small.
i18n.addResourceBundle('th', 'catalog', th);
i18n.addResourceBundle('en', 'catalog', en);
