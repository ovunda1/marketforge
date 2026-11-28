// The menu selector (M11c): a small solid ▶ drawn as SVG, the size of a capital letter.
export function MenuArrow() {
  return (
    <svg className="menu-arrow" viewBox="0 0 6 10" aria-hidden="true" focusable="false">
      <path d="M0 0L6 5L0 10z" fill="currentColor" />
    </svg>
  );
}
