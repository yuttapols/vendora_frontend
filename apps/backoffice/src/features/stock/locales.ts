import en from '../../../locales/en/stock.json';
import th from '../../../locales/th/stock.json';
import i18n from '../../lib/i18n';

// Loaded with the stock pages only, so the first load of the back office stays small.
i18n.addResourceBundle('th', 'stock', th);
i18n.addResourceBundle('en', 'stock', en);
