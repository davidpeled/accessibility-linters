import { Button } from "./Button";
import { IconButton } from "./IconButton";

export interface ProductCardProps {
  name: string;
  price: string;
  photo: string;
  onAdd: () => void;
  onFavorite: () => void;
}

export function ProductCard({ name, price, photo, onAdd, onFavorite }: ProductCardProps) {
  return (
    <article className="ds-card">
      <img src={photo} alt={name} />
      <h3>{name}</h3>
      <p>{price}</p>
      <Button onClick={onAdd}>Add to cart</Button>
      <IconButton icon="cart" aria-label={`Save ${name}`} onClick={onFavorite} />
      <a href={`/products/${name}`}>Details</a>
    </article>
  );
}
