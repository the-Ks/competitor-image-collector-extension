import { useState } from 'react';
import type { BackendProductChangeEvent, BackendProductImage } from '../api/products';
import { backendAssetUrl } from '../api/backendOrigin';
import { resolveImageChangeContentUrl } from '../utils/imageChange';

type ImageChangePreviewProps = {
  event: BackendProductChangeEvent;
  productId: number;
  image?: BackendProductImage | null;
  onPreview?: () => void;
};

export function ImageChangePreview({ event, productId, image, onPreview }: ImageChangePreviewProps) {
  const contentUrl = resolveImageChangeContentUrl(event, productId);
  const [imageFailed, setImageFailed] = useState(false);
  const imageContentUrl = backendAssetUrl(image?.content_url ?? null);
  const canPreview = Boolean(contentUrl && image && image.product_id === productId && imageContentUrl === contentUrl && onPreview);

  if (!contentUrl || imageFailed) {
    return <span className="image-change-preview image-change-preview-unavailable" role="img" aria-label="图片暂不可用"><span>图片暂不可用</span></span>;
  }

  const imageNode = (
    <img
      src={contentUrl}
      alt=""
      loading="lazy"
      onError={() => setImageFailed(true)}
    />
  );

  if (canPreview) {
    return <button type="button" className="image-change-preview image-button-reset" aria-label="预览新增图片" onClick={onPreview}>{imageNode}</button>;
  }

  return <span className="image-change-preview" role="img" aria-label="新增图片缩略图">{imageNode}</span>;
}
