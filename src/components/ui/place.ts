const MARGIN = 8;

export interface FloatingPosition {
  left: number;
  top?: number;
  bottom?: number;
}

/**
 * Fixed position for a panel of `width` px next to `el`: to its right, else its left,
 * else above / below it. Anchored by its bottom in the lower part of the screen.
 */
export function placeBeside(el: HTMLElement, width: number): FloatingPosition {
  const r = el.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const fitsRight = r.right + MARGIN + width <= vw - MARGIN;
  const fitsLeft = r.left - MARGIN - width >= MARGIN;
  const lowerHalf = r.top > vh * 0.55;

  if (fitsRight || fitsLeft) {
    const left = fitsRight ? r.right + MARGIN : r.left - MARGIN - width;
    return lowerHalf ? { left, bottom: Math.max(MARGIN, vh - r.bottom) } : { left, top: Math.max(MARGIN, r.top) };
  }
  const left = Math.min(Math.max(MARGIN, r.left), vw - width - MARGIN);
  return lowerHalf ? { left, bottom: vh - r.top + MARGIN } : { left, top: r.bottom + MARGIN };
}
