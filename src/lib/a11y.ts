const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true',
  );
}

/**
 * Traps keyboard Tab navigation inside a modal container and handles Escape.
 * Returns a cleanup function that restores focus to the trigger element if provided.
 */
export function activateFocusTrap(
  container: HTMLElement,
  onEscape: () => void,
  returnFocusTo?: HTMLElement | null,
): () => void {
  const focusables = getFocusableElements(container);
  const first = focusables[0];
  if (first) {
    requestAnimationFrame(() => first.focus());
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onEscape();
      return;
    }
    if (event.key !== 'Tab') return;

    const currentFocusables = getFocusableElements(container);
    if (currentFocusables.length === 0) return;

    const firstEl = currentFocusables[0]!;
    const lastEl = currentFocusables[currentFocusables.length - 1]!;

    if (event.shiftKey) {
      if (document.activeElement === firstEl || !container.contains(document.activeElement)) {
        event.preventDefault();
        lastEl.focus();
      }
    } else {
      if (document.activeElement === lastEl || !container.contains(document.activeElement)) {
        event.preventDefault();
        firstEl.focus();
      }
    }
  };

  document.addEventListener('keydown', handleKeyDown);
  return () => {
    document.removeEventListener('keydown', handleKeyDown);
    if (returnFocusTo && typeof returnFocusTo.focus === 'function') {
      returnFocusTo.focus();
    }
  };
}
