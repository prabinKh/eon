import { afterEach, describe, expect, it } from "vitest";
import { installTextareaTabs } from "./textareaTabs";

const press = (el: Element, key: string, init: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(e);
  return e.defaultPrevented;
};

describe("textarea tabs", () => {
  let uninstall = () => {};
  afterEach(() => { uninstall(); document.body.innerHTML = ""; });

  it("types a tab, and Esc then Tab leaves the box", () => {
    uninstall = installTextareaTabs();
    document.body.innerHTML = "<textarea>ab</textarea><input />";
    const ta = document.querySelector("textarea")!;
    ta.focus();
    ta.setSelectionRange(1, 1);
    expect(press(ta, "Tab")).toBe(true);
    expect(ta.value).toBe("a\tb");
    expect(press(ta, "Tab", { shiftKey: true })).toBe(false);
    press(ta, "Escape");
    expect(press(ta, "Tab")).toBe(false);
    expect(press(document.querySelector("input")!, "Tab")).toBe(false);
  });

  it("respects data-tab=focus", () => {
    uninstall = installTextareaTabs();
    document.body.innerHTML = '<textarea data-tab="focus"></textarea>';
    expect(press(document.querySelector("textarea")!, "Tab")).toBe(false);
  });
});
