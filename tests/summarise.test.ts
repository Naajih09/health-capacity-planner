import { describe, it, expect } from "vitest";
import { extractText } from "../api/summarise";

describe("Gemini response parsing", () => {
  it("joins the text parts of the first candidate", () => {
    const resp = { candidates: [{ content: { parts: [{ text: "France ranks " }, { text: "first." }] } }] };
    expect(extractText(resp)).toBe("France ranks first.");
  });
  it("returns an empty string when the response has no text", () => {
    expect(extractText({ candidates: [] })).toBe("");
    expect(extractText({})).toBe("");
  });
});