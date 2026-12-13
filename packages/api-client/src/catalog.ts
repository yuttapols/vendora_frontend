// Iteration 2 catalog and stock API, written by hand. Checked field by field against the real backend
// (feature/ITER2-catalog-stock, merged as backend main f88ab21: controllers, DTOs and tests; the image and
// menu paths against feature/ITER2-images-menu a935c09). Once its
// OpenAPI is exported, `pnpm gen:api` puts these paths into schema.d.ts: then delete CatalogPaths and
// point the types below at components['schemas'].
// Backend rules worth knowing here: every text refuses control characters (line breaks too, so a
// description is one line); stock changes, availability, bulk actions and option groups all raise
// `version`, so a product form must expect 409 ER-000-005 on save.

export interface Envelope<T> {
  status?: string;
  errorCode?: string;
  errorDesc?: string;
  displayMessage?: string;
  data?: T;
  requestId?: string;
}

export interface PageResponse<T> {
  items?: T[];
  page?: number;
  size?: number;
  totalItems?: number;
}

export interface CursorResponse<T> {
  items?: T[];
  nextCursor?: string | null;
}

export interface Category {
  id: number;
  name: string;
  nameEn?: string | null;
  sortOrder: number;
  active: boolean;
  itemCount: number;
}

export interface CategoryRequest {
  name: string;
  nameEn?: string | null;
  active: boolean;
}

export interface CatalogOption {
  id: number;
  name: string;
  nameEn?: string | null;
  priceDeltaSatang: number;
  available: boolean;
}

export interface OptionGroup {
  id: number;
  name: string;
  nameEn?: string | null;
  minSelect: number;
  maxSelect: number;
  options: CatalogOption[];
}

export interface OptionRequest {
  id?: number;
  name: string;
  nameEn?: string | null;
  priceDeltaSatang: number;
  available: boolean;
}

export interface OptionGroupRequest {
  id?: number;
  name: string;
  nameEn?: string | null;
  minSelect: number;
  maxSelect: number;
  options: OptionRequest[];
}

/** One row of GET /products: ProductDto without description and optionGroups. */
export interface ProductSummary {
  id: number;
  categoryId: number;
  name: string;
  nameEn?: string | null;
  sku?: string | null;
  priceSatang: number;
  imageUrl?: string | null;
  thumbnailUrl?: string | null;
  available: boolean;
  trackStock: boolean;
  stockQty: number;
  lowStockThreshold: number;
  lowStock: boolean;
  soldOut: boolean;
  sortOrder: number;
  version: number;
  updatedAt?: string;
}

export interface Product extends ProductSummary {
  description?: string | null;
  descriptionEn?: string | null;
  optionGroups?: OptionGroup[];
}

export interface ProductFields {
  categoryId: number;
  name: string;
  nameEn: string | null;
  description: string | null;
  descriptionEn: string | null;
  sku: string | null;
  priceSatang: number;
  available: boolean;
  trackStock: boolean;
  lowStockThreshold: number;
  sortOrder: number;
}

export type CreateProductRequest = ProductFields & { optionGroups: OptionGroupRequest[] };
export type UpdateProductRequest = ProductFields & { version: number };

export interface ProductQuery {
  categoryId?: number;
  q?: string;
  available?: boolean;
  lowStock?: boolean;
  page?: number;
  size?: number;
  sort?: string;
}

export type BulkAction = 'ACTIVATE' | 'DEACTIVATE' | 'DELETE' | 'MOVE';

export interface BulkRequest {
  ids: number[];
  action: BulkAction;
  categoryId?: number;
}

export interface StockRow {
  productId: number;
  name: string;
  nameEn?: string | null;
  categoryId: number;
  thumbnailUrl?: string | null;
  available: boolean;
  stockQty: number;
  lowStockThreshold: number;
  lowStock: boolean;
  soldOut: boolean;
}

export interface StockQuery {
  lowOnly?: boolean;
  q?: string;
  page?: number;
  size?: number;
}

export type StockAdjustType = 'RESTOCK' | 'ADJUST';

export interface StockAdjustRequest {
  type: StockAdjustType;
  quantity: number;
  note: string | null;
}

export interface StockAdjustResult {
  productId: number;
  stockQty: number;
  lowStock: boolean;
  soldOut: boolean;
  movementId: number;
}

export type StockReason = 'ORDER_ACCEPTED' | 'ORDER_CANCELLED' | 'RESTOCK' | 'ADJUST';

export interface StockMovement {
  id: number;
  productId: number;
  productName: string;
  qtyChange: number;
  qtyAfter: number;
  reason: StockReason;
  note?: string | null;
  orderId?: number | null;
  createdBy?: { id: number; fullName: string } | null;
  createdAt: string;
}

export interface MovementQuery {
  productId?: number;
  reason?: StockReason;
  from?: string;
  to?: string;
  cursor?: string;
  size?: number;
}

export interface OrderingSettings {
  employeeCanAdjustStock: boolean;
}

/** POST /products/{id}/image: the new picture's URLs and the product's new version. */
export interface ProductImage {
  imageUrl: string;
  thumbnailUrl: string;
  version: number;
}

// ---- Public storefront menu (GET /public/shops/{slug}/menu, backend MenuDto) ----
// Names are already in the asked locale (en falls back to th). Null fields are left out of the JSON, so
// description, the image URLs and optionGroups can be missing. No stock numbers are ever sent (Q4).

export interface MenuOption {
  id: number;
  name: string;
  priceDeltaSatang: number;
  available: boolean;
}

export interface MenuOptionGroup {
  id: number;
  name: string;
  minSelect: number;
  maxSelect: number;
  options: MenuOption[];
}

export interface MenuProduct {
  id: number;
  name: string;
  description?: string;
  priceSatang: number;
  imageUrl?: string;
  thumbnailUrl?: string;
  /** available && !soldOut */
  orderable: boolean;
  soldOut: boolean;
  optionGroups?: MenuOptionGroup[];
}

export interface MenuCategory {
  id: number;
  name: string;
  products: MenuProduct[];
}

export interface Menu {
  locale: string;
  categories: MenuCategory[];
}

// ---- Typing for openapi-fetch, in the shape openapi-typescript generates ----

type Op<Res, Params extends object = { path?: never; query?: never }, Body = never> = {
  parameters: Params & { header?: never; cookie?: never };
  responses: { 200: { headers: { [name: string]: unknown }; content: { '*/*': Envelope<Res> } } };
} & ([Body] extends [never]
  ? { requestBody?: never }
  : { requestBody: { content: { 'application/json': Body } } });
type Id = { path: { id: number }; query?: never };
type ProductId = { path: { productId: number }; query?: never };
type Query<Q> = { path?: never; query?: Q };
interface Item {
  parameters: { query?: never; header?: never; path?: never; cookie?: never };
}

export interface CatalogPaths {
  '/api/v1/admin/catalog/categories': Item & {
    get: Op<Category[]>;
    post: Op<Category, { path?: never; query?: never }, CategoryRequest>;
  };
  '/api/v1/admin/catalog/categories/order': Item & {
    put: Op<Category[], { path?: never; query?: never }, { ids: number[] }>;
  };
  '/api/v1/admin/catalog/categories/{id}': Item & {
    put: Op<Category, Id, CategoryRequest>;
    delete: Op<null, Id>;
  };
  '/api/v1/admin/catalog/products': Item & {
    get: Op<PageResponse<ProductSummary>, Query<ProductQuery>>;
    post: Op<Product, { path?: never; query?: never }, CreateProductRequest>;
  };
  '/api/v1/admin/catalog/products/bulk': Item & {
    post: Op<{ affected: number }, { path?: never; query?: never }, BulkRequest>;
  };
  '/api/v1/admin/catalog/products/{id}': Item & {
    get: Op<Product, Id>;
    put: Op<Product, Id, UpdateProductRequest>;
    delete: Op<null, Id>;
  };
  '/api/v1/admin/catalog/products/{id}/availability': Item & {
    patch: Op<{ id: number; available: boolean; version: number }, Id, { available: boolean }>;
  };
  '/api/v1/admin/catalog/products/{id}/image': Item & {
    // multipart field "file": callers send FormData through bodySerializer.
    post: Op<ProductImage, Id, Record<string, never>>;
  };
  '/api/v1/admin/catalog/products/{id}/option-groups': Item & {
    put: Op<Product, Id, { version: number; groups: OptionGroupRequest[] }>;
  };
  '/api/v1/admin/stock': Item & {
    get: Op<PageResponse<StockRow>, Query<StockQuery>>;
  };
  '/api/v1/admin/stock/{productId}/adjust': Item & {
    post: Op<StockAdjustResult, ProductId, StockAdjustRequest>;
  };
  '/api/v1/admin/stock/movements': Item & {
    get: Op<CursorResponse<StockMovement>, Query<MovementQuery>>;
  };
  '/api/v1/admin/settings/ordering': Item & {
    get: Op<OrderingSettings>;
    put: Op<OrderingSettings, { path?: never; query?: never }, OrderingSettings>;
  };
  '/api/v1/public/shops/{slug}/menu': Item & {
    get: Op<Menu, { path: { slug: string }; query?: { locale?: 'th' | 'en' } }>;
  };
}
