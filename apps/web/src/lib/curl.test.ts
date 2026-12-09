import { describe, expect, it } from "vitest";
import { buildUrl, CurlParseError, isForbiddenHeader, parseCurl, tokenize, toCurl } from "./curl";

const headerMap = (headers: { key: string; value: string; enabled: boolean }[]) =>
  Object.fromEntries(headers.filter((h) => h.enabled).map((h) => [h.key, h.value]));

describe("tokenize", () => {
  it("handles quotes, escapes and line continuations", () => {
    expect(tokenize(`curl 'a b' "c \\"d\\"" e\\ f \\\n  g`)).toEqual(["curl", "a b", 'c "d"', "e f", "g"]);
  });

  it("handles $'…' strings", () => {
    expect(tokenize(`curl $'it\\'s\\n\\x41'`)).toEqual(["curl", "it's\nA"]);
  });

  it("joins adjacent quoted parts", () => {
    expect(tokenize(`curl 'it'\\''s'`)).toEqual(["curl", "it's"]);
  });

  it("reports an unclosed quote", () => {
    expect(() => tokenize(`curl 'abc`)).toThrow(CurlParseError);
  });
});

describe("parseCurl", () => {
  it("parses a simple GET with query params", () => {
    const r = parseCurl("curl https://api.example.com/users?page=2&q=hello%20world");
    expect(r.method).toBe("GET");
    expect(r.url).toBe("https://api.example.com/users");
    expect(r.params.map((p) => [p.key, p.value])).toEqual([
      ["page", "2"],
      ["q", "hello world"],
    ]);
    expect(r.bodyMode).toBe("none");
  });

  it("parses a Chrome 'Copy as cURL' JSON POST", () => {
    const r = parseCurl(`curl 'https://api.example.com/items' \\
  -H 'accept: application/json' \\
  -H 'content-type: application/json' \\
  --data-raw '{"name":"pen","qty":2}' \\
  --compressed`);
    expect(r.method).toBe("POST");
    expect(headerMap(r.headers)).toEqual({ accept: "application/json", "content-type": "application/json" });
    expect(r.bodyMode).toBe("raw");
    expect(r.rawBody).toBe('{"name":"pen","qty":2}');
    expect(r.warnings).toEqual([]);
  });

  it("handles grouped short flags and attached values", () => {
    const r = parseCurl(`curl -sSL -XPUT -H'X-Key: 1' https://x.test/a`);
    expect(r.method).toBe("PUT");
    expect(headerMap(r.headers)).toEqual({ "X-Key": "1" });
  });

  it("turns form data into editable fields", () => {
    const r = parseCurl(`curl -d 'a=1' -d 'b=two words' https://x.test`);
    expect(r.method).toBe("POST");
    expect(r.bodyMode).toBe("urlencoded");
    expect(r.formFields.map((f) => [f.key, f.value])).toEqual([
      ["a", "1"],
      ["b", "two words"],
    ]);
    expect(headerMap(r.headers)["Content-Type"]).toBe("application/x-www-form-urlencoded");
  });

  it("supports --json", () => {
    const r = parseCurl(`curl --json '{"a":1}' https://x.test`);
    expect(r.method).toBe("POST");
    expect(headerMap(r.headers)).toEqual({ "Content-Type": "application/json", Accept: "application/json" });
  });

  it("moves data into the query with -G", () => {
    const r = parseCurl(`curl -G -d q=cats --data-urlencode 'tag=a&b' https://x.test/search`);
    expect(r.method).toBe("GET");
    expect(buildUrl(r)).toBe("https://x.test/search?q=cats&tag=a%26b");
  });

  it("builds Basic auth from -u", () => {
    const r = parseCurl(`curl -u user:pass https://x.test`);
    expect(headerMap(r.headers).Authorization).toBe(`Basic ${btoa("user:pass")}`);
  });

  it("parses multipart fields and file uploads", () => {
    const r = parseCurl(`curl -F name=Sid -F 'avatar=@/tmp/me.png;type=image/png' https://x.test/upload`);
    expect(r.bodyMode).toBe("multipart");
    expect(r.formFields[0]).toMatchObject({ key: "name", value: "Sid", type: "text" });
    expect(r.formFields[1]).toMatchObject({ key: "avatar", type: "file", fileHint: "/tmp/me.png" });
  });

  it("adds http:// to a bare host and uses HEAD for -I", () => {
    const r = parseCurl(`curl -I example.com`);
    expect(r.method).toBe("HEAD");
    expect(r.url).toBe("http://example.com");
  });

  it("warns about options a browser can't honour", () => {
    const r = parseCurl(`curl -k -d @body.json https://x.test`);
    expect(r.warnings.length).toBe(2);
  });

  it("rejects text that is not a cURL command", () => {
    expect(() => parseCurl("wget https://x.test")).toThrow(CurlParseError);
    expect(() => parseCurl("curl -s")).toThrow(/No URL/);
  });
});

describe("toCurl", () => {
  it("round-trips a parsed command", () => {
    const original = `curl -X PATCH 'https://x.test/a?b=1' -H 'Authorization: Bearer t' --data-raw '{"it'\\''s":true}'`;
    const again = parseCurl(toCurl(parseCurl(original)));
    expect(again.method).toBe("PATCH");
    expect(buildUrl(again)).toBe("https://x.test/a?b=1");
    expect(again.rawBody).toBe(`{"it's":true}`);
    expect(headerMap(again.headers)).toMatchObject({ Authorization: "Bearer t" });
  });
});

describe("isForbiddenHeader", () => {
  it("flags headers browsers refuse to set", () => {
    expect(isForbiddenHeader("Cookie")).toBe(true);
    expect(isForbiddenHeader("sec-ch-ua")).toBe(true);
    expect(isForbiddenHeader("Authorization")).toBe(false);
  });
});
