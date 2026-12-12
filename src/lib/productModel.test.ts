import { describe, expect, it } from "vitest";
import { getModelCode, getNameModelCode } from "./productModel";

describe("getModelCode", () => {
  it("uses the Model: line from the specs first", () => {
    expect(getModelCode({ name: "Anything", specs: ["General - Model: IT-TVSD1800"] })).toBe("IT-TVSD1800");
  });
  it("uses the code before ' - ' at the start of the name", () => {
    expect(getModelCode({ name: "IPS3 R3-7320U - Lenovo IdeaPad", specs: [] })).toBe("IPS3 R3-7320U");
  });
  it("finds a model number inside the name", () => {
    expect(getModelCode({ name: "Dahua DHI-LPH65-SC410-S2 65’’ Smart Board", specs: [] })).toBe("DHI-LPH65-SC410-S2");
    expect(getNameModelCode("Dahua DHI-LPH75-SC410-S2 75’’ Smart Board (8GB RAM | 128GB Storage)")).toBe("DHI-LPH75-SC410-S2");
  });
  it("falls back to the whole name", () => {
    expect(getModelCode({ name: "Gaming Mouse Pad XL", specs: [] })).toBe("Gaming Mouse Pad XL");
    expect(getNameModelCode("Wi-Fi Router")).toBeNull();
  });
});
