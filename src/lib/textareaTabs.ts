/**
 * Lets people type real tab characters in every multi-line text box on the site and admin.
 *
 * - Tab inserts a tab at the cursor (works with undo and with React's onChange).
 * - Shift+Tab, or pressing Esc first, still moves to the next/previous field, so keyboard users are never stuck.
 * - A textarea can opt out with data-tab="focus".
 */
let escapedFor: EventTarget | null = null;

const insertTab = (el: HTMLTextAreaElement) => {
  // execCommand keeps the browser's undo history and fires a normal input event
  if (document.execCommand?.("insertText", false, "\t")) return;
  const { selectionStart: start, selectionEnd: end, value } = el;
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
  setter?.call(el, value.slice(0, start) + "\t" + value.slice(end));
  el.selectionStart = el.selectionEnd = start + 1;
  el.dispatchEvent(new Event("input", { bubbles: true }));
};

export function onTextareaKeyDown(e: KeyboardEvent) {
  const el = e.target;
  if (!(el instanceof HTMLTextAreaElement) || el.readOnly || el.disabled || el.dataset.tab === "focus") return;
  if (e.key === "Escape") {
    escapedFor = el;
    return;
  }
  if (e.key !== "Tab" || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) {
    escapedFor = null;
    return;
  }
  if (escapedFor === el) {
    escapedFor = null; // Esc then Tab: leave the box as usual
    return;
  }
  e.preventDefault();
  insertTab(el);
}

export function installTextareaTabs() {
  document.addEventListener("keydown", onTextareaKeyDown, true);
  return () => document.removeEventListener("keydown", onTextareaKeyDown, true);
}
