import {
  LDM_BASE,
  buildScene,
  detectPageType,
  parseLdmPage,
  parseProfilesPage,
  parseRoomPage,
  parseTabletopBlocks,
} from "../public/tabletop.js";

export {
  LDM_BASE,
  buildScene,
  detectPageType,
  parseLdmPage,
  parseProfilesPage,
  parseRoomPage,
  parseTabletopBlocks,
};

export function parseModuleInfo(html, moduleId) {
  return {
    moduleId,
    title: textBetween(html, "<h1", "</h1>")?.replace(/<[^>]+>/g, "").trim() ?? null,
    rooms: parseLinks(html)
      .filter((link) => link.href.includes("Session.aspx"))
      .map((link) => ({
        title: link.text,
        href: absolutize(link.href),
        roomId: new URL(absolutize(link.href)).searchParams.get("room"),
      }))
      .filter((room) => room.roomId),
    profilesUrl: `${LDM_BASE}/PlayerProfiles.aspx?module=${moduleId}`,
  };
}

export function parseRoom(html, moduleId, roomId) {
  const parsed = parseRoomPage(html, { moduleId, roomId });
  return {
    moduleId,
    roomId,
    title: parsed.title,
    pageType: parsed.pageType,
    blocks: parsed.blocks,
    environments: parsed.environments,
    actors: parsed.actors,
    scene: parsed.scene,
    parserInfo: parsed.parserInfo,
  };
}

export function parseProfiles(html, moduleId) {
  const parsed = parseProfilesPage(html, { moduleId });
  return {
    moduleId,
    pageType: parsed.pageType,
    characters: parsed.characters,
    blocks: parsed.blocks,
    actors: parsed.actors,
    scene: parsed.scene,
    parserInfo: parsed.parserInfo,
  };
}

function parseLinks(html) {
  return [...String(html || "").matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)].map((match) => ({
    href: decodeHtml(match[1]),
    text: stripTagsPreservingText(match[2]).trim(),
  }));
}

function stripTagsPreservingText(html) {
  return decodeHtml(
    String(html || "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|h\d|tr|li)>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/\r/g, "")
  );
}

function textBetween(source, startToken, endToken) {
  const start = String(source || "").indexOf(startToken);
  if (start < 0) return null;
  const contentStart = String(source || "").indexOf(">", start);
  const end = String(source || "").indexOf(endToken, contentStart);
  if (contentStart < 0 || end < 0) return null;
  return String(source || "").slice(contentStart + 1, end);
}

function absolutize(href) {
  return new URL(href, LDM_BASE).toString();
}

function decodeHtml(value) {
  return String(value || "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'");
}
