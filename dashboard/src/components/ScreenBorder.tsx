// The game-screen border (M11c): one dim green dotted line 16 px inside the viewport. An
// SVG rect so the dots are square and can march (very slowly; off for reduced motion).
export function ScreenBorder() {
  return (
    <svg className="screen-border" aria-hidden="true" focusable="false">
      <rect x="0" y="0" width="100%" height="100%" />
    </svg>
  );
}
