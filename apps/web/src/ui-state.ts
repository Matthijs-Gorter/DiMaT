/**
 * The game client rebuilds its DOM on every server message. These helpers carry the
 * transient browser state that players notice losing (focus, typed text, scroll position,
 * open <details>) across a rebuild. Elements opt in with a stable `data-ui-key`;
 * `data-ui-stick="bottom"` keeps a scroll container pinned to its end when it was there.
 */
export interface UiSnapshot {
  focusKey: string | null;
  selection: [number, number] | null;
  values: Map<string, string>;
  scroll: Map<string, { top: number; left: number; atBottom: boolean }>;
  open: Map<string, boolean>;
}

const keyOf = (element: Element | null): string | null =>
  element instanceof HTMLElement ? element.dataset.uiKey ?? null : null;

const isTextField = (element: Element): element is HTMLInputElement | HTMLTextAreaElement =>
  element instanceof HTMLTextAreaElement
  || (element instanceof HTMLInputElement && ['text', 'search', 'url', 'email', ''].includes(element.type));

export function captureUiState(root: ParentNode): UiSnapshot {
  const snapshot: UiSnapshot = { focusKey: null, selection: null, values: new Map(), scroll: new Map(), open: new Map() };
  const active = document.activeElement;
  if (active && root.contains(active)) {
    snapshot.focusKey = keyOf(active);
    if (snapshot.focusKey && isTextField(active) && active.selectionStart !== null && active.selectionEnd !== null) {
      snapshot.selection = [active.selectionStart, active.selectionEnd];
    }
  }
  for (const element of Array.from(root.querySelectorAll<HTMLElement>('[data-ui-key]'))) {
    const key = element.dataset.uiKey!;
    if (isTextField(element)) snapshot.values.set(key, element.value);
    if (element instanceof HTMLDetailsElement) snapshot.open.set(key, element.open);
    if (element.scrollHeight > element.clientHeight || element.scrollWidth > element.clientWidth) {
      snapshot.scroll.set(key, {
        top: element.scrollTop,
        left: element.scrollLeft,
        atBottom: element.scrollHeight - element.scrollTop - element.clientHeight < 4,
      });
    }
  }
  return snapshot;
}

export function restoreUiState(root: ParentNode, snapshot: UiSnapshot): void {
  for (const element of Array.from(root.querySelectorAll<HTMLElement>('[data-ui-key]'))) {
    const key = element.dataset.uiKey!;
    const value = snapshot.values.get(key);
    if (value !== undefined && isTextField(element) && element.value === '') element.value = value;
    const open = snapshot.open.get(key);
    if (open !== undefined && element instanceof HTMLDetailsElement) element.open = open;
    const scroll = snapshot.scroll.get(key);
    const stick = element.dataset.uiStick === 'bottom';
    if (stick && (!scroll || scroll.atBottom)) element.scrollTop = element.scrollHeight;
    else if (scroll) { element.scrollTop = scroll.top; element.scrollLeft = scroll.left; }
  }
  if (snapshot.focusKey) {
    const target = Array.from(root.querySelectorAll<HTMLElement>('[data-ui-key]')).find(element => element.dataset.uiKey === snapshot.focusKey);
    if (target && !(target as HTMLButtonElement).disabled) {
      target.focus({ preventScroll: true });
      if (snapshot.selection && isTextField(target)) {
        try { target.setSelectionRange(snapshot.selection[0], snapshot.selection[1]); } catch { /* not all input types support selection */ }
      }
    }
  }
}
