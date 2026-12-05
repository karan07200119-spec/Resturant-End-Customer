// The green / red / amber square mark shown on Indian menus.
export default function FoodMark({ type }) {
  if (!type) return null;
  return <span className={`foodmark foodmark--${type}`} title={type.replace('_', '-')} aria-label={type.replace('_', '-')} />;
}
