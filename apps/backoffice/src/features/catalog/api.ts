import {
  unwrap,
  type BulkRequest,
  type Category,
  type CategoryRequest,
  type CreateProductRequest,
  type OptionGroupRequest,
  type PageResponse,
  type Product,
  type ProductImage,
  type ProductQuery,
  type ProductSummary,
  type UpdateProductRequest,
} from '@vendora/api-client';
import { api } from '../../lib/api';

export const PRODUCT_PAGE_SIZE = 20;

export const catalogKeys = {
  all: ['catalog'] as const,
  categories: ['catalog', 'categories'] as const,
  products: (q: ProductQuery) => ['catalog', 'products', q] as const,
  product: (id: number) => ['catalog', 'product', id] as const,
};

export async function listCategories(): Promise<Category[]> {
  return unwrap(await api.GET('/api/v1/admin/catalog/categories')) ?? [];
}
export async function createCategory(body: CategoryRequest): Promise<Category | undefined> {
  return unwrap(await api.POST('/api/v1/admin/catalog/categories', { body }));
}
export async function updateCategory(id: number, body: CategoryRequest): Promise<Category | undefined> {
  return unwrap(await api.PUT('/api/v1/admin/catalog/categories/{id}', { params: { path: { id } }, body }));
}
export async function deleteCategory(id: number): Promise<void> {
  await api.DELETE('/api/v1/admin/catalog/categories/{id}', { params: { path: { id } } });
}
/** Every category that is not deleted, in the new order. */
export async function reorderCategories(ids: number[]): Promise<Category[]> {
  return unwrap(await api.PUT('/api/v1/admin/catalog/categories/order', { body: { ids } })) ?? [];
}

export async function listProducts(query: ProductQuery): Promise<PageResponse<ProductSummary> | undefined> {
  return unwrap(
    await api.GET('/api/v1/admin/catalog/products', {
      params: { query: { ...query, size: PRODUCT_PAGE_SIZE } },
    }),
  );
}
export async function getProduct(id: number): Promise<Product | undefined> {
  return unwrap(await api.GET('/api/v1/admin/catalog/products/{id}', { params: { path: { id } } }));
}
export async function createProduct(body: CreateProductRequest): Promise<Product | undefined> {
  return unwrap(await api.POST('/api/v1/admin/catalog/products', { body }));
}
export async function updateProduct(id: number, body: UpdateProductRequest): Promise<Product | undefined> {
  return unwrap(await api.PUT('/api/v1/admin/catalog/products/{id}', { params: { path: { id } }, body }));
}
/** The whole set: rows without an id are new, rows left out are deleted. */
export async function putOptionGroups(
  id: number,
  version: number,
  groups: OptionGroupRequest[],
): Promise<Product | undefined> {
  return unwrap(
    await api.PUT('/api/v1/admin/catalog/products/{id}/option-groups', {
      params: { path: { id } },
      body: { version, groups },
    }),
  );
}
export async function setAvailability(id: number, available: boolean) {
  return unwrap(
    await api.PATCH('/api/v1/admin/catalog/products/{id}/availability', {
      params: { path: { id } },
      body: { available },
    }),
  );
}
export async function deleteProduct(id: number): Promise<void> {
  await api.DELETE('/api/v1/admin/catalog/products/{id}', { params: { path: { id } } });
}
export async function bulkProducts(body: BulkRequest): Promise<number> {
  return unwrap(await api.POST('/api/v1/admin/catalog/products/bulk', { body }))?.affected ?? 0;
}

/** Replaces the picture (multipart field "file"); the product's version goes up. */
export async function uploadProductImage(id: number, file: File): Promise<ProductImage | undefined> {
  const form = new FormData();
  form.append('file', file);
  return unwrap(
    await api.POST('/api/v1/admin/catalog/products/{id}/image', {
      params: { path: { id } },
      body: {},
      bodySerializer: () => form,
    }),
  );
}
