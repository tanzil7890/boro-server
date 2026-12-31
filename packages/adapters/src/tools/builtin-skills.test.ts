import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BORO_DOCS_URLS, BUILTIN_AGENT_SKILLS } from "./builtin-skills.prompt.js";

const repoFile = (path: string) => new URL(`../../../../${path}`, import.meta.url);
const CHANGELOG_URL = "https://boro.invalid/changelog.md";

describe("Boro skill", () => {
  it("links only to docs pages the repository holds", () => {
    const skill = BUILTIN_AGENT_SKILLS.find((s) => s.name === "Boro")!;
    const urls = [...skill.content.matchAll(/https?:\/\/\S+/g)].map((match) => match[0]);
    expect(urls).toEqual(BORO_DOCS_URLS);
    expect(BORO_DOCS_URLS).toContain(CHANGELOG_URL);
    for (const url of urls.filter((url) => url !== CHANGELOG_URL)) {
      // The index page has no file of its own; every other link names one.
      if (url === "https://boro.invalid/docs.md") continue;
      const slug = /^https:\/\/boro\.invalid\/docs\/([\w-]+)\.md$/.exec(url)?.[1];
      expect(slug, url).toBeDefined();
      expect(existsSync(repoFile(`docs/${slug}.md`)), url).toBe(true);
    }
  });
});
