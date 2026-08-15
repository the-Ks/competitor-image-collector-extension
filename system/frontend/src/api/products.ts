export type BackendReviewFields = {
  state: 'PRESENT_WITH_ITEMS' | 'PRESENT_EMPTY' | 'NOT_FOUND' | 'AMBIGUOUS';
  summary_display: string | null;
  visible_contents: string[];
};

export type BackendProductParameter = {
  name: string;
  value: string;
};

export type BackendProductSnapshot = {
  id: number;
  schema_version: string;
  selector_contract_version: string;
  source_captured_at: string;
  server_received_at: string;
  payload_sha256: string;
  title: string;
  store: string | null;
  current_price_text: string;
  original_price_text: string | null;
  sales_text: string | null;
  inventory_text: string | null;
  promotion_texts: string[];
  parameters: BackendProductParameter[];
  reviews: BackendReviewFields;
};

export type BackendProduct = {
  id: number;
  platform: 'TAOBAO';
  external_product_id: string;
  canonical_url: string;
  first_seen_at: string;
  last_seen_at: string;
  snapshot_count: number;
  cover_image_url: string | null;
  image_count: number;
  image_categories: Record<'main' | 'sku' | 'detail' | 'other', number>;
  latest_snapshot: BackendProductSnapshot | null;
};

export type BackendProductImageCategory = 'main' | 'sku' | 'detail' | 'other';

export type BackendProductImage = {
  id: number;
  product_id: number;
  category: BackendProductImageCategory;
  sort_order: number;
  source_url: string | null;
  sha256: string;
  mime_type: 'image/jpeg' | 'image/png' | 'image/webp';
  file_size: number;
  width: number | null;
  height: number | null;
  first_snapshot_id: number | null;
  content_url: string;
  created_at: string;
  updated_at: string;
};

export type BackendProductListResponse = {
  items: BackendProduct[];
  page: number;
  page_size: number;
  total: number;
};

export type BackendProductSnapshotsResponse = {
  product_id: number;
  items: BackendProductSnapshot[];
  total: number;
};

export type BackendProductImagesResponse = {
  product_id: number;
  items: BackendProductImage[];
  total: number;
  categories: Record<BackendProductImageCategory, number>;
};

async function requestJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  if (typeof fetch !== 'function') {
    throw new Error('当前环境不支持本机 API 请求');
  }
  const response = await fetch(path, {
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!response.ok) {
    throw new Error(`本机 API 请求失败：${response.status}`);
  }
  return response.json() as Promise<T>;
}

export function listBackendProducts(signal?: AbortSignal) {
  return requestJson<BackendProductListResponse>('/api/v1/products?platform=TAOBAO&page=1&page_size=100', signal);
}

export function getBackendProduct(productId: number, signal?: AbortSignal) {
  return requestJson<BackendProduct>(`/api/v1/products/${productId}`, signal);
}

export function listBackendProductSnapshots(productId: number, signal?: AbortSignal) {
  return requestJson<BackendProductSnapshotsResponse>(`/api/v1/products/${productId}/snapshots`, signal);
}

export function listBackendProductImages(productId: number, signal?: AbortSignal) {
  return requestJson<BackendProductImagesResponse>(`/api/v1/products/${productId}/images`, signal);
}
