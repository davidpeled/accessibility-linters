// expect: a11y-gate/jsx-a11y/no-autofocus, a11y-gate/jsx-a11y/anchor-is-valid
export function Banner() {
  return (
    <div>
      <input aria-label="Coupon" autoFocus />
      <a href="#">Read more</a>
    </div>
  );
}
