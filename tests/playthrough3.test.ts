// The playthrough bot on seed 3, in its own file so it runs alongside the others.
import { describe, it } from "vitest";
import { reachesMars } from "./mars";

describe("full playthrough", () => {
  it("a simple player reaches Mars (seed 3)", () => reachesMars(3));
});
