import type { CSSProperties } from "react";
import type { ProductCard } from "@/lib/types";
import { imageUrl } from "@/lib/utils";

/** Product picture, with generated artwork until an image is added. */
export default function Cover({ product, brand, width = 600 }: { product: Pick<ProductCard, "name" | "image" | "color" | "categories">; brand: string; width?: number }) {
  const url = product.image ? imageUrl(product.image, width) : null;
  // eslint-disable-next-line @next/next/no-img-element
  if (url) return <img className="cover" src={url} alt={product.name} loading="lazy" />;
  return (
    <div className="cover art" style={{ "--accent": product.color } as CSSProperties} role="img" aria-label={product.name}>
      <div className="book">
        <small>{brand}</small>
        <strong>{product.name}</strong>
        <em>{product.categories[0]}</em>
      </div>
    </div>
  );
}
