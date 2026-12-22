/** Restart a short CSS animation on an explicit user action. */
export function replayClassAnimation(
  element: HTMLElement,
  className: string,
): void {
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
}
