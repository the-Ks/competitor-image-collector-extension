import type { BackendProductChangeEvent } from '../api/products';
import { backendAssetUrl } from '../api/backendOrigin';

const imageContentPathPattern = /^\/api\/v1\/products\/([1-9]\d*)\/images\/([1-9]\d*)\/content$/;

export function resolveImageChangeContentUrl(event: BackendProductChangeEvent, productId: number) {
  if (event.change_type !== 'IMAGE_ADDED' || event.product_id !== productId || typeof event.new_value !== 'string') {
    return null;
  }
  const match = imageContentPathPattern.exec(event.new_value);
  if (!match || Number(match[1]) !== productId) return null;
  return backendAssetUrl(event.new_value);
}
