import { describe, it, expect } from "vitest";
import { extractText } from "../api/summarise";

describe("Gemini response parsing", () => {
  it("joins the text parts and reads the finish reason", () => {
    const resp = { candidates: [{ finishReason: "STOP", content: { parts: [{ text: "France ranks " }, { text: "first." }] } }] };
    expect(extractText(resp)).toEqual({ text: "France ranks first.", finishReason: "STOP" });
  });
  it("reports MAX_TOKENS when the reply was cut off", () => {
    const resp = { candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [{ text: "For Australia" }] } }] };
    expect(extractText(resp).finishReason).toBe("MAX_TOKENS");
  });
  it("returns empty text when the response has no candidates", () => {
    expect(extractText({ candidates: [] })).toEqual({ text: "", finishReason: "UNKNOWN" });
    expect(extractText({})).toEqual({ text: "", finishReason: "UNKNOWN" });
  });
});