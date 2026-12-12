import { describe, expect, it } from "vitest";
import { isContentWrite } from "./liveContent";

describe("isContentWrite", () => {
  it("counts admin saves that change the site", () => {
    expect(isContentWrite("patch", "/admin/products/abc/")).toBe(true);
    expect(isContentWrite("post", "/api/admin/hero-settings/")).toBe(true);
    expect(isContentWrite("put", "/companies/eon/footer/")).toBe(true);
    expect(isContentWrite("delete", "http://localhost:3300/api/store/categories/x/")).toBe(true);
  });
  it("ignores reads, logs, chats and per-user data", () => {
    expect(isContentWrite("get", "/admin/products/")).toBe(false);
    expect(isContentWrite("post", "/admin/activity/")).toBe(false);
    expect(isContentWrite("post", "/admin/chat-messages/")).toBe(false);
    expect(isContentWrite("post", "/store/wishlist/")).toBe(false);
    expect(isContentWrite("post", "/admin/upload/")).toBe(false);
    expect(isContentWrite("post", "/dealers/queries/")).toBe(false);
    expect(isContentWrite("post", "/account/login/")).toBe(false);
  });
});
