import {
  unwrap,
  type CursorResponse,
  type MovementQuery,
  type OrderingSettings,
  type PageResponse,
  type StockAdjustRequest,
  type StockAdjustResult,
  type StockMovement,
  type StockQuery,
  type StockRow,
} from '@vendora/api-client';
import { api } from '../../lib/api';

export const STOCK_PAGE_SIZE = 20;

export const stockKeys = {
  all: ['stock'] as const,
  list: (q: StockQuery) => ['stock', 'list', q] as const,
  lowCount: ['stock', 'low-count'] as const,
  movements: (q: Omit<MovementQuery, 'cursor'>) => ['stock', 'movements', q] as const,
};

export async function listStock(query: StockQuery): Promise<PageResponse<StockRow> | undefined> {
  return unwrap(
    await api.GET('/api/v1/admin/stock', { params: { query: { ...query, size: STOCK_PAGE_SIZE } } }),
  );
}

/** How many tracked products are at or below their threshold (design §7: lowOnly + size=1). */
export async function countLowStock(): Promise<number> {
  return (
    unwrap(await api.GET('/api/v1/admin/stock', { params: { query: { lowOnly: true, size: 1 } } }))
      ?.totalItems ?? 0
  );
}

export async function adjustStock(
  productId: number,
  body: StockAdjustRequest,
): Promise<StockAdjustResult | undefined> {
  return unwrap(
    await api.POST('/api/v1/admin/stock/{productId}/adjust', { params: { path: { productId } }, body }),
  );
}

export async function listMovements(
  query: MovementQuery,
): Promise<CursorResponse<StockMovement> | undefined> {
  return unwrap(await api.GET('/api/v1/admin/stock/movements', { params: { query } }));
}

export async function getOrderingSettings(): Promise<OrderingSettings | undefined> {
  return unwrap(await api.GET('/api/v1/admin/settings/ordering'));
}

export async function putOrderingSettings(body: OrderingSettings): Promise<OrderingSettings | undefined> {
  return unwrap(await api.PUT('/api/v1/admin/settings/ordering', { body }));
}
