import { describe, expect, it } from "vitest";
import { buildSceneZipUrl, decodeSceneZipPayload, encodeSceneZipPayload, readSceneZipFromUrl, zipLinkWarning } from "../public/scene-codec.js";

describe("scene zip codec", () => {
  it("roundtrips scene yaml through zlib + base64url", () => {
    const yaml = `{TT_ENVIRONMENT}\nname: Test\n{TT_ENVIRONMENT_END}\n\n{TT_ACTOR}\nid: hero\nposition: A1\naction: "Line one\\nLine two"\n{TT_ACTOR_END}`;
    const payload = encodeSceneZipPayload(yaml);

    expect(decodeSceneZipPayload(payload)).toBe(yaml);
  });

  it("reads zipped scene from URL and warns on long links", () => {
    const yaml = `{TT_ENVIRONMENT}\nname: Test\n{TT_ENVIRONMENT_END}`;
    const url = buildSceneZipUrl("https://example.com", yaml);

    expect(readSceneZipFromUrl(url)).toBe(yaml);
    expect(zipLinkWarning("x".repeat(2001))).toContain("may not work");
    expect(zipLinkWarning(url)).toBe("");
  });
});
