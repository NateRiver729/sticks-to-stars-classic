import { describe, it, expect } from "vitest";
import { isBrowserChord } from "../src/core/webguard";

describe("v0.327 Windows app hardening", () => {
  it("swallows reload, zoom, print and find", () => {
    for (const c of ["Ctrl+KeyR", "Ctrl+Equal", "Ctrl+Minus", "Ctrl+KeyP", "Ctrl+KeyF", "F3"]) expect(isBrowserChord(c, true, false)).toBe(true);
  });
  it("leaves game keys alone, even when they share a browser chord", () => {
    expect(isBrowserChord("KeyR", true, false)).toBe(false);
    expect(isBrowserChord("Ctrl+KeyS", true, true)).toBe(false);
  });
  it("keeps developer tools in dev builds only", () => {
    expect(isBrowserChord("F12", true, false)).toBe(true);
    expect(isBrowserChord("F12", false, false)).toBe(false);
  });
});
