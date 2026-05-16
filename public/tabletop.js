export const LDM_BASE = "https://l.dm.am";

const BLOCK_PATTERN = /\{TT_(ENVIRONMENT|ACTOR)\}([\s\S]*?)\{TT_\1_END\}/g;
const SOURCE_PRIORITY = new Map([
  ["profiles-profile", 0],
  ["room-profile", 1],
  ["room-post", 2],
]);

export function detectPageType(html) {
  const source = String(html || "");
  if (/\bid\s*=\s*["']playersDescDiv["']/i.test(source) || /Session\.aspx/i.test(source)) return "room";
  if (/PlayerProfiles\.aspx/i.test(source) || /<h2\b/i.test(source)) return "profiles";
  return "unknown";
}

export function parseLdmPage(html, options = {}) {
  const pageType = options.pageType && options.pageType !== "unknown" ? options.pageType : detectPageType(html);
  if (pageType === "room") return parseRoomPage(html, options);
  if (pageType === "profiles") return parseProfilesPage(html, options);
  return {
    pageType: "unknown",
    moduleId: options.moduleId ?? null,
    roomId: options.roomId ?? null,
    title: extractHeadingText(html),
    blocks: [],
    environments: [],
    actors: [],
    scene: { environment: null, actors: [], environments: [], actorEntries: [], environmentEntry: null },
    characters: [],
    parserInfo: buildParserInfo({
      pageType: "unknown",
      moduleId: options.moduleId ?? null,
      roomId: options.roomId ?? null,
      title: extractHeadingText(html),
      blocks: [],
      environments: [],
      actors: [],
      scene: { environment: null, actors: [] },
      characters: [],
    }),
  };
}

export function parseRoomPage(html, options = {}) {
  const profileHtml = extractElementById(html, "playersDescDiv") ?? "";
  const roomHtml = profileHtml ? html.replace(profileHtml, "") : html;
  const postBlocks = parseTabletopBlocks(stripTagsPreservingText(roomHtml), {
    source: "room",
    origin: "room-post",
    pageType: "room",
    area: "post",
  });
  const profileBlocks = parseTabletopBlocks(stripTagsPreservingText(profileHtml), {
    source: "profile",
    origin: "room-profile",
    pageType: "room",
    area: "profile",
  });
  const blocks = [...postBlocks, ...profileBlocks];
  const sceneState = buildSceneState(blocks);
  return {
    pageType: "room",
    moduleId: options.moduleId ?? null,
    roomId: options.roomId ?? null,
    title: extractHeadingText(html),
    blocks,
    environments: blocks.filter((block) => block.type === "environment"),
    actors: blocks.filter((block) => block.type === "actor"),
    scene: buildScene(blocks),
    sceneEntries: sceneState,
    parserInfo: buildParserInfo({
      pageType: "room",
      moduleId: options.moduleId ?? null,
      roomId: options.roomId ?? null,
      title: extractHeadingText(html),
      blocks,
      environments: blocks.filter((block) => block.type === "environment"),
      actors: blocks.filter((block) => block.type === "actor"),
      scene: buildScene(blocks),
      characters: [],
    }),
  };
}

export function parseProfilesPage(html, options = {}) {
  const sections = splitCharacterSections(html);
  const blocks = [];
  const characters = [];

  for (const section of sections) {
    const avatars = parseAvatarImages(section.html);
    const profileStart = findProfileBodyStart(section.html);
    const header = profileStart >= 0 ? section.html.slice(0, profileStart) : section.html;
    const body = profileStart >= 0 ? section.html.slice(profileStart) : "";
    const fallbackAvatars = parseCharacterImages(header);
    const profileImages = parseCharacterImages(body);
    const actorBlocks = parseTabletopBlocks(stripTagsPreservingText(section.html), {
      source: "profile",
      origin: "profiles-profile",
      pageType: "profiles",
      area: "profile",
      characterName: section.name,
    }).map((block) => ({
      ...block,
      data: normalizeActor({ ...block.data, character: block.data.character ?? section.name }),
      characterName: section.name,
    }));

    blocks.push(...actorBlocks);
    if (avatars.length || fallbackAvatars.length || profileImages.length || actorBlocks.length) {
      characters.push({
        name: section.name,
        avatars: avatars.length ? avatars : fallbackAvatars,
        profileImages,
        actors: actorBlocks.map((block) => compactFields(block.data)),
      });
    }
  }

  return {
    pageType: "profiles",
    moduleId: options.moduleId ?? null,
    roomId: null,
    title: extractHeadingText(html),
    blocks,
    environments: [],
    actors: blocks.filter((block) => block.type === "actor"),
    scene: {
      environment: null,
      actors: blocks.filter((block) => block.type === "actor").map((block) => compactFields(block.data)),
    },
    sceneEntries: {
      environment: null,
      actors: blocks.filter((block) => block.type === "actor").map((block) => block.data),
      environments: [],
      actorEntries: blocks.filter((block) => block.type === "actor"),
      environmentEntry: null,
    },
    characters,
    parserInfo: buildParserInfo({
      pageType: "profiles",
      moduleId: options.moduleId ?? null,
      roomId: null,
      title: extractHeadingText(html),
      blocks,
      environments: [],
      actors: blocks.filter((block) => block.type === "actor"),
      scene: {
        environment: null,
        actors: blocks.filter((block) => block.type === "actor").map((block) => compactFields(block.data)),
      },
      characters,
    }),
  };
}

export function buildParserInfo(parsed = {}) {
  const blocks = parsed.blocks || [];
  const characters = parsed.characters || [];
  const scene = parsed.scene || { environment: null, actors: [] };
  const images = collectImages(parsed);

  return {
    target: {
      pageType: parsed.pageType || "unknown",
      moduleId: parsed.moduleId ?? null,
      roomId: parsed.roomId ?? null,
      title: parsed.title ?? null,
    },
    counts: {
      blocks: blocks.length,
      environments: (parsed.environments || []).length,
      actors: (parsed.actors || []).length,
      characters: characters.length,
      images: images.length,
      sceneActors: (scene.actors || []).length,
    },
    images,
    characterProfiles: characters.map((character) => ({
      name: character.name,
      avatars: character.avatars?.length || 0,
      profileImages: character.profileImages?.length || 0,
      actors: (character.actors || []).map((actor) => ({
        id: actor.id || null,
        name: actor.name || actor.character || null,
      })),
    })),
    environments: (parsed.environments || []).map((entry) => ({
      origin: entry.origin || null,
      source: entry.source || null,
      name: entry.data?.name || null,
      timestamp: entry.data?.timestamp ?? null,
      backgroundUrl: entry.data?.background?.url ?? null,
      canvas: entry.data?.canvas ?? null,
    })),
    actors: (parsed.actors || []).map((entry) => ({
      id: entry.data?.id || null,
      name: entry.data?.name || entry.data?.character || null,
      character: entry.data?.character || null,
      origin: entry.origin || null,
      source: entry.source || null,
      position: entry.data?.position || entry.data?.grid_coord || null,
      tokenUrl: entry.data?.token?.url || null,
    })),
    scene: {
      environment: scene.environment || null,
      actors: scene.actors || [],
    },
  };
}

export function parseTabletopBlocks(text, source = "room") {
  const details = typeof source === "string" ? { source } : { ...(source || {}) };
  const sourceName = details.source || "room";
  const origin = details.origin || (sourceName === "room" ? "room-post" : "profiles-profile");
  return [...String(text || "").matchAll(BLOCK_PATTERN)].map((match, index) => {
    const type = match[1].toLowerCase();
    const raw = dedent(match[2]).trim();
    const data = parseLooseBlock(type, raw);
    const normalized = type === "actor" ? normalizeActor(data) : normalizeEnvironment(data);
    return {
      index,
      source: sourceName,
      origin,
      pageType: details.pageType || null,
      area: details.area || null,
      characterName: details.characterName || null,
      type,
      raw,
      data: normalized,
    };
  });
}

export function parseActorBlock(text) {
  const block = parseSingleBlock(text, "actor");
  return block ? normalizeActor(block) : null;
}

export function parseEnvironmentBlock(text) {
  const block = parseSingleBlock(text, "environment");
  return block ? normalizeEnvironment(block) : null;
}

export function buildScene(blocks) {
  const scene = buildSceneState(blocks);
  return {
    environment: toSceneEnvironment(scene.environment),
    actors: scene.actors.map((actor) => toSceneActor(actor)),
  };
}

function buildSceneState(blocks) {
  const environments = blocks.filter((block) => block.type === "environment");
  const actors = blocks.filter((block) => block.type === "actor" && block.data?.id);
  const environmentEntry = [...environments].sort(compareSnapshotBlocks).at(-1) ?? null;
  const environment = environmentEntry?.data ?? null;
  const environmentTimestamp = timestampValue(environment?.timestamp);
  const actorEntries = new Map();

  for (const block of actors) {
    if (timestampValue(block.data.timestamp) < environmentTimestamp) continue;
    const id = String(block.data.id);
    const current = actorEntries.get(id);
    if (!current || compareActorSnapshot(block, current) >= 0) actorEntries.set(id, block);
  }

  const snapshotActors = [...actorEntries.values()]
    .map((entry) => entry.data)
    .filter(hasActorLocation);

  return {
    environment,
    actors: snapshotActors,
    environments,
    actorEntries: [...actorEntries.values()],
    environmentEntry,
  };
}

export function normalizeEnvironment(environment = {}) {
  const hasGrid = Object.prototype.hasOwnProperty.call(environment, "grid");
  const hasBackground = Object.prototype.hasOwnProperty.call(environment, "background");
  const grid = environment.grid && typeof environment.grid === "object" ? environment.grid : {};
  const background = environment.background && typeof environment.background === "object" ? environment.background : {};
  const normalized = {
    ...environment,
    name: environment.name ?? null,
    canvas: environment.canvas ?? null,
    scale: finiteOrValue(environment.scale),
    unit: environment.unit ?? null,
    timestamp: environment.timestamp ?? null,
  };
  if (hasBackground) {
    normalized.background = {
      ...background,
      url: background.url ?? null,
    };
  }
  if (hasGrid) {
    normalized.grid = {
      ...grid,
      type: grid.type ?? null,
      cell: finiteOrValue(grid.cell),
      marginH: finiteOrValue(grid.marginH),
      marginV: finiteOrValue(grid.marginV),
    };
  }
  return normalized;
}

export function normalizeActor(actor = {}) {
  const token = actor.token && typeof actor.token === "object" ? actor.token : {};
  const bars = actor.bars && typeof actor.bars === "object" ? actor.bars : {};
  return {
    ...actor,
    id: actor.id != null ? String(actor.id) : null,
    type: actor.type ?? null,
    character: actor.character ?? null,
    name: actor.name ?? null,
    position: actor.position ?? actor.grid_coord ?? actor.gridCoord ?? null,
    grid_coord: actor.grid_coord ?? actor.gridCoord ?? null,
    x: finiteOrValue(actor.x),
    y: finiteOrValue(actor.y),
    size: finiteOrValue(actor.size ?? token.size) ?? actor.size ?? token.size ?? null,
    rotation: finiteOrValue(actor.rotation ?? token.rotation),
    timestamp: actor.timestamp ?? token.timestamp ?? null,
    ac: actor.ac ?? token.ac ?? null,
    action: actor.action ?? null,
    info: actor.info ?? null,
    ribbon: actor.ribbon ?? token.ribbon ?? null,
    ribbonVisible: actor.ribbonVisible ?? token.ribbonVisible ?? null,
    borderStyle: actor.borderStyle ?? token.borderStyle ?? token.style ?? null,
    borderWidth: finiteOrValue(actor.borderWidth ?? token.borderWidth ?? token.width),
    borderPaint: actor.borderPaint ?? token.borderPaint ?? token.paint ?? null,
    borderColorA: actor.borderColorA ?? token.borderColorA ?? token.colorA ?? null,
    borderColorB: actor.borderColorB ?? token.borderColorB ?? token.colorB ?? null,
    borderDirection: actor.borderDirection ?? token.borderDirection ?? token.direction ?? null,
    deleted: actor.deleted ?? token.deleted ?? null,
    bars: { ...bars },
    token: {
      ...token,
      source: token.source ?? actor.source ?? null,
      url: token.url ?? actor.url ?? null,
      placeholder: token.placeholder ?? actor.placeholder ?? null,
      color: token.color ?? actor.color ?? null,
      crop: token.crop ?? actor.crop ?? null,
      cropX: finiteOrValue(token.cropX ?? actor.cropX),
      cropY: finiteOrValue(token.cropY ?? actor.cropY),
      cropSize: finiteOrValue(token.cropSize ?? actor.cropSize),
      rotation: finiteOrValue(token.rotation ?? actor.rotation),
      avatarIndex: finiteOrValue(token.avatarIndex ?? actor.avatarIndex),
      imageIndex: finiteOrValue(token.imageIndex ?? actor.imageIndex),
      index: finiteOrValue(token.index ?? actor.index),
      barrier: finiteOrValue(token.barrier ?? actor.barrier),
    },
  };
}

export function normalizeDisplayActor(actor = {}) {
  const normalized = normalizeActor(actor);
  const token = normalized.token || {};
  const hp = parseHp(normalized.bars?.hp || normalized.hp || token.hp || "");
  const crop = actorCropValues(normalized);
  return {
    id: String(normalized.id || normalized.name || normalized.character || `token-${Date.now()}`),
    type: normalized.type || null,
    character: normalized.character || "",
    name: String(normalized.name || normalized.character || normalized.id || "Token"),
    x: finiteOrNull(normalized.x),
    y: finiteOrNull(normalized.y),
    gridCoord: normalized.grid_coord || normalized.position || null,
    position: normalized.position || normalized.grid_coord || null,
    timestamp: normalized.timestamp || "",
    size: Math.max(0.5, Number.parseFloat(normalized.size) || 1),
    imageUrl: token.url || normalized.url || normalized.imageUrl || "",
    placeholder: token.placeholder ?? normalized.placeholder ?? initials(normalized.name || normalized.character || normalized.id || "?"),
    color: token.color || normalized.color || "#2f6fed",
    cropX: crop.x,
    cropY: crop.y,
    cropSize: crop.size,
    rotation: Number(normalized.rotation ?? token.rotation ?? 0),
    flipX: Boolean(normalized.flipX ?? token.flipX ?? false),
    flipY: Boolean(normalized.flipY ?? token.flipY ?? false),
    shape: normalized.shape || token.shape || "circle",
    hpCurrent: hp.current,
    hpMax: hp.max,
    barrier: Number(normalized.barrier ?? token.barrier ?? 0),
    ac: normalized.ac || token.ac || "",
    action: normalized.action || "",
    info: normalized.info || "",
    ribbon: normalized.ribbon || token.ribbon || "",
    ribbonVisible: normalized.ribbonVisible ?? token.ribbonVisible ?? false,
    borderStyle: normalized.borderStyle || token.borderStyle || token.style || "solid",
    borderWidth: finiteOrNull(normalized.borderWidth ?? token.borderWidth ?? token.width),
    borderPaint: normalized.borderPaint || token.borderPaint || token.paint || "solid",
    borderColorA: normalized.borderColorA || token.borderColorA || token.colorA || "#20252c",
    borderColorB: normalized.borderColorB || token.borderColorB || token.colorB || "#f7d774",
    borderDirection: normalized.borderDirection || token.borderDirection || token.direction || "left-right",
    deleted: normalized.deleted ?? token.deleted ?? false,
    dirty: Boolean(normalized.dirty),
  };
}

export function stringifyEnvironmentBlock(environment) {
  const env = normalizeEnvironment(environment);
  const lines = ["{TT_ENVIRONMENT}"];
  if (env.name) lines.push(`name: ${yamlValue(env.name)}`);
  if (env.canvas) lines.push(`canvas: ${yamlValue(env.canvas)}`);
  if (env.timestamp != null && env.timestamp !== "") lines.push(`timestamp: ${yamlValue(env.timestamp)}`);
  if (env.scale != null && env.scale !== "") lines.push(`scale: ${yamlValue(env.scale)}`);
  if (env.unit) lines.push(`unit: ${yamlValue(env.unit)}`);
  if (env.background) {
    lines.push("background:");
    if (env.background.url !== undefined) lines.push(`  url: ${yamlValue(env.background.url)}`);
  }
  if (env.grid) {
    lines.push("grid:");
    if (env.grid.type) lines.push(`  type: ${yamlValue(env.grid.type)}`);
    if (env.grid.cell != null && env.grid.cell !== "") lines.push(`  cell: ${yamlValue(env.grid.cell)}`);
    if (env.grid.marginH != null && env.grid.marginH !== "") lines.push(`  marginH: ${yamlValue(env.grid.marginH)}`);
    if (env.grid.marginV != null && env.grid.marginV !== "") lines.push(`  marginV: ${yamlValue(env.grid.marginV)}`);
  }
  lines.push("{TT_ENVIRONMENT_END}");
  return lines.join("\n");
}

export function stringifyActorBlock(actor, options = {}) {
  const token = normalizeDisplayActor(actor);
  const lines = ["{TT_ACTOR}"];
  lines.push(`id: ${yamlValue(token.id)}`);
  if (token.timestamp) lines.push(`timestamp: ${yamlValue(token.timestamp)}`);
  if (token.type) lines.push(`type: ${yamlValue(token.type)}`);
  if (token.character) lines.push(`character: ${yamlValue(token.character)}`);
  if (token.name) lines.push(`name: ${yamlValue(token.name)}`);

  const hasExplicitPosition = options.forcePosition || token.gridCoord || token.position ||
    (Number.isFinite(token.x) && Number.isFinite(token.y)) || options.environment;
  if (hasExplicitPosition) {
    const position = options.position || actorScenePosition(options.environment, token);
    const coord = options.environment ? pointToGridCoord(options.environment, position) : (token.gridCoord || token.position);
    if (coord) {
      lines.push(`grid_coord: ${yamlValue(coord)}`);
    } else {
      lines.push(`x: ${yamlValue(Math.round(position.x ?? 0))}`);
      lines.push(`y: ${yamlValue(Math.round(position.y ?? 0))}`);
    }
  }

  lines.push(`size: ${yamlValue(token.size || 1)}`);
  lines.push(`deleted: ${yamlValue(Boolean(token.deleted))}`);
  if (token.ac) lines.push(`ac: ${yamlValue(token.ac)}`);
  if (token.action) lines.push(`action: ${yamlValue(token.action)}`);
  if (token.info) lines.push(`info: ${yamlValue(token.info)}`);
  if (token.hpMax) {
    lines.push("bars:");
    lines.push(`  hp: ${yamlValue(`${token.hpCurrent ?? 0}/${token.hpMax}`)}`);
  }
  if (token.imageUrl || token.placeholder) {
    lines.push("token:");
    lines.push(`  source: ${yamlValue(token.imageUrl ? "url" : "placeholder")}`);
    if (token.imageUrl) lines.push(`  url: ${yamlValue(token.imageUrl)}`);
    if (token.placeholder != null) lines.push(`  placeholder: ${yamlValue(token.placeholder)}`);
    if (token.color) lines.push(`  color: ${yamlValue(token.color)}`);
    if (token.shape) lines.push(`  shape: ${yamlValue(token.shape)}`);
    lines.push(`  cropX: ${yamlValue(token.cropX ?? 50)}`);
    lines.push(`  cropY: ${yamlValue(token.cropY ?? 50)}`);
    lines.push(`  cropSize: ${yamlValue(token.cropSize ?? 100)}`);
    lines.push(`  rotation: ${yamlValue(token.rotation ?? 0)}`);
    lines.push(`  ribbonVisible: ${yamlValue(token.ribbonVisible !== false)}`);
    lines.push(`  borderStyle: ${yamlValue(token.borderStyle || "solid")}`);
    lines.push(`  borderWidth: ${yamlValue(token.borderWidth ?? 0)}`);
    lines.push(`  borderPaint: ${yamlValue(token.borderPaint || "solid")}`);
    if (token.ribbon) lines.push(`  ribbon: ${yamlValue(token.ribbon)}`);
    if ((token.borderPaint || "solid") !== "none") lines.push(`  borderColorA: ${yamlValue(token.borderColorA || "#20252c")}`);
    if (token.borderPaint === "gradient") {
      lines.push(`  borderColorB: ${yamlValue(token.borderColorB || "#f7d774")}`);
      lines.push(`  borderDirection: ${yamlValue(token.borderDirection || "left-right")}`);
    }
    if (token.barrier) lines.push(`  barrier: ${yamlValue(token.barrier)}`);
  } else {
    lines.push("token:");
    if (token.shape) lines.push(`  shape: ${yamlValue(token.shape)}`);
    lines.push(`  ribbonVisible: ${yamlValue(token.ribbonVisible !== false)}`);
    lines.push(`  borderStyle: ${yamlValue(token.borderStyle || "solid")}`);
    lines.push(`  borderWidth: ${yamlValue(token.borderWidth ?? 0)}`);
    lines.push(`  borderPaint: ${yamlValue(token.borderPaint || "solid")}`);
    if (token.ribbon) lines.push(`  ribbon: ${yamlValue(token.ribbon)}`);
    if ((token.borderPaint || "solid") !== "none") lines.push(`  borderColorA: ${yamlValue(token.borderColorA || "#20252c")}`);
    if (token.borderPaint === "gradient") {
      lines.push(`  borderColorB: ${yamlValue(token.borderColorB || "#f7d774")}`);
      lines.push(`  borderDirection: ${yamlValue(token.borderDirection || "left-right")}`);
    }
  }
  lines.push("{TT_ACTOR_END}");
  return lines.join("\n");
}

export function parseCanvasSize(value) {
  const match = String(value || "").match(/(\d+)\s*x\s*(\d+)/i);
  return {
    width: match ? Number(match[1]) : 1600,
    height: match ? Number(match[2]) : 1000,
  };
}

export function pointToGridCoord(environment, point) {
  const env = normalizeSceneEnvironment(environment);
  if (!point || env.grid?.type !== "square") return null;
  const cell = Number(env.grid.cell) || 70;
  const marginH = Number(env.grid.marginH) || 0;
  const marginV = Number(env.grid.marginV) || 0;
  const colFloat = (point.x - marginH - cell / 2) / cell;
  const rowFloat = (point.y - marginV - cell / 2) / cell;
  const col = Math.round(colFloat);
  const row = Math.round(rowFloat);
  const epsilon = 0.01;
  if (col < 0 || row < 0 || Math.abs(colFloat - col) > epsilon || Math.abs(rowFloat - row) > epsilon) return null;
  return columnLabel(col) + String(row + 1);
}

export function gridCoordToPoint(environment, coord) {
  const env = normalizeSceneEnvironment(environment);
  if (!coord || env.grid?.type !== "square") return null;
  const match = String(coord).match(/^([A-Z]+)(\d+)$/i);
  if (!match) return null;
  const cell = Number(env.grid.cell) || 70;
  const marginH = Number(env.grid.marginH) || 0;
  const marginV = Number(env.grid.marginV) || 0;
  const col = match[1].toUpperCase().split("").reduce((sum, char) => sum * 26 + char.charCodeAt(0) - 64, 0) - 1;
  const row = Number(match[2]) - 1;
  return { x: marginH + col * cell + cell / 2, y: marginV + row * cell + cell / 2 };
}

export function actorScenePosition(environment, actor) {
  const env = normalizeSceneEnvironment(environment);
  if (Number.isFinite(actor?.x) && Number.isFinite(actor?.y)) return { x: actor.x, y: actor.y };
  const coordPoint = gridCoordToPoint(env, actor?.gridCoord || actor?.position);
  if (coordPoint) return coordPoint;
  return { x: env.width / 2, y: env.height / 2 };
}

export function yamlValue(value) {
  const text = String(value ?? "");
  if (!text) return "";
  if (text.startsWith("#")) return JSON.stringify(text);
  if (/^[A-Za-z0-9_.#:/?=&,%+ -]+$/.test(text)) return text;
  return JSON.stringify(text);
}

export class ActorDisplay {
  constructor(actor = {}, options = {}) {
    this.actor = normalizeDisplayActor({ ...actor, ...options });
  }

  borderWidth(size) {
    const width = this.actor.borderWidth;
    if (width === null || width === undefined || width === "") return Math.max(2, size * 0.07);
    const number = Number(width);
    return Number.isFinite(number) ? Math.max(0, number * size / 100) : Math.max(2, size * 0.07);
  }

  imageCrop(image) {
    const minSide = Math.min(image.naturalWidth, image.naturalHeight);
    const cropSize = Math.max(1, minSide * finiteOrFallback(this.actor.cropSize, 100) / 100);
    const maxX = image.naturalWidth - cropSize;
    const maxY = image.naturalHeight - cropSize;
    return {
      x: maxX * finiteOrFallback(this.actor.cropX, 50) / 100,
      y: maxY * finiteOrFallback(this.actor.cropY, 50) / 100,
      size: cropSize,
    };
  }

  borderStroke(ctx, centerX, centerY, radius) {
    if (this.actor.borderPaint !== "gradient") return this.actor.borderColorA || "#20252c";
    if (this.actor.borderDirection === "center-edge") {
      const innerRadius = Math.max(0, radius - this.borderWidth(radius * 2));
      const radial = ctx.createRadialGradient(centerX, centerY, innerRadius, centerX, centerY, radius);
      radial.addColorStop(0, this.actor.borderColorA || "#20252c");
      radial.addColorStop(1, this.actor.borderColorB || "#f7d774");
      return radial;
    }
    let start = { x: centerX - radius, y: centerY };
    let end = { x: centerX + radius, y: centerY };
    if (this.actor.borderDirection === "top-bottom") {
      start = { x: centerX, y: centerY - radius };
      end = { x: centerX, y: centerY + radius };
    } else if (this.actor.borderDirection === "bottom-left-top-right") {
      start = { x: centerX - radius, y: centerY + radius };
      end = { x: centerX + radius, y: centerY - radius };
    }
    const gradient = ctx.createLinearGradient(start.x, start.y, end.x, end.y);
    gradient.addColorStop(0, this.actor.borderColorA || "#20252c");
    gradient.addColorStop(1, this.actor.borderColorB || "#f7d774");
    return gradient;
  }

  draw(ctx, options = {}) {
    const size = Math.max(1, Number(options.size) || 256);
    const centerX = Number(options.centerX) || size / 2;
    const centerY = Number(options.centerY) || size / 2;
    const shape = options.shape || this.actor.shape || "circle";
    const image = options.image || null;
    const borderWidth = this.borderWidth(size);
    const contentSize = Math.max(1, size - borderWidth * 2);
    const contentX = centerX - size / 2 + borderWidth;
    const contentY = centerY - size / 2 + borderWidth;
    const focused = Boolean(options.focused);
    const borderRadius = Math.max(1, size / 2 - borderWidth / 2);

    ctx.save();
    beginShapePath(ctx, shape, contentX, contentY, contentSize, contentSize);
    ctx.clip();

    if (image?.naturalWidth) {
      const crop = this.imageCrop(image);
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate((Number(this.actor.rotation) || 0) * Math.PI / 180);
      ctx.scale(this.actor.flipX ? -1 : 1, this.actor.flipY ? -1 : 1);
      ctx.drawImage(image, crop.x, crop.y, crop.size, crop.size, -contentSize / 2, -contentSize / 2, contentSize, contentSize);
      ctx.restore();
    } else {
      ctx.fillStyle = this.actor.color || "#2f6fed";
      ctx.fillRect(contentX, contentY, contentSize, contentSize);
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 ${Math.round(size * 0.28)}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const label = (this.actor.placeholder ?? "").slice(0, 4);
      if (label) ctx.fillText(label, centerX, centerY);
    }

    if (this.actor.ribbonVisible !== false && this.actor.ribbon) {
      ctx.fillStyle = this.actor.ribbon;
      ctx.beginPath();
      ctx.moveTo(centerX - size / 2, centerY - size / 2);
      ctx.lineTo(centerX - size / 2 + size * 0.52, centerY - size / 2);
      ctx.lineTo(centerX - size / 2, centerY - size / 2 + size * 0.52);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    if (this.actor.borderStyle !== "none" && this.actor.borderPaint !== "none" && borderWidth > 0) {
      ctx.save();
      ctx.lineWidth = borderWidth;
      ctx.strokeStyle = this.borderStroke(ctx, centerX, centerY, borderRadius);
      if (this.actor.borderStyle === "dashed") ctx.setLineDash([borderWidth * 1.4, borderWidth * 0.9]);
      beginShapeStroke(ctx, shape, centerX, centerY, size, borderWidth / 2);
      ctx.stroke();
      if (this.actor.borderStyle === "dashed") {
        ctx.setLineDash([]);
        ctx.lineWidth = Math.max(1, borderWidth * 0.18);
        beginShapeStroke(ctx, shape, centerX, centerY, size, ctx.lineWidth / 2);
        ctx.stroke();
      }
      if (this.actor.borderStyle === "double") {
        ctx.lineWidth = Math.max(1, borderWidth * 0.35);
        beginShapeStroke(ctx, shape, centerX, centerY, size - borderWidth * 3, ctx.lineWidth / 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (focused) {
      ctx.save();
      ctx.lineWidth = Math.max(2, size * 0.07);
      ctx.strokeStyle = "#f7d774";
      beginShapeStroke(ctx, shape, centerX, centerY, size + ctx.lineWidth * 0.9, ctx.lineWidth / 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function parseSingleBlock(text, type) {
  const block = String(text || "").match(type === "actor"
    ? /\{TT_ACTOR\}([\s\S]*?)\{TT_ACTOR_END\}/
    : /\{TT_ENVIRONMENT\}([\s\S]*?)\{TT_ENVIRONMENT_END\}/);
  const raw = block ? block[1] : text;
  const data = parseLooseBlock(type, dedent(String(raw || "")).trim());
  if (type === "actor" && !data?.token && !data?.id && !data?.name && !data?.character) return null;
  if (type === "environment" && !data?.name && !data?.canvas && !data?.background && !data?.grid) return null;
  return data;
}

function parseLooseBlock(type, raw) {
  const sectionKeys = {
    environment: new Set(["background", "grid"]),
    actor: new Set(["bars", "token"]),
  }[type] ?? new Set();

  const topKeys = {
    environment: new Set(["name", "canvas", "background", "grid", "scale", "unit", "timestamp"]),
    actor: new Set(["id", "type", "character", "name", "position", "grid_coord", "x", "y", "size", "rotation", "timestamp", "ac", "action", "info", "ribbon", "ribbonVisible", "borderStyle", "borderWidth", "borderPaint", "borderColorA", "borderColorB", "borderDirection", "deleted", "bars", "token"]),
  }[type] ?? new Set();
  const sectionOwnedKeys = {
    actor: {
      token: new Set(["source", "url", "placeholder", "color", "crop", "cropX", "cropY", "cropSize", "rotation", "avatarIndex", "imageIndex", "index", "barrier", "ribbon", "ribbonVisible", "borderStyle", "borderWidth", "borderPaint", "borderColorA", "borderColorB", "borderDirection", "shape", "flipX", "flipY"]),
      bars: new Set(),
    },
    environment: {
      background: new Set(["url"]),
      grid: new Set(["type", "cell", "marginH", "marginV"]),
    },
  }[type] ?? {};

  const data = {};
  let currentSection = null;

  for (const sourceLine of String(raw || "").split("\n")) {
    const line = sourceLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = line.match(/^([^:]+):(.*)$/);
    if (!match) continue;
    const key = match[1].trim();
    const value = match[2].trim();
    if (sectionKeys.has(key)) {
      data[key] = {};
      currentSection = key;
      continue;
    }
    const currentSectionKeys = sectionOwnedKeys[currentSection];
    if (currentSection && (currentSectionKeys?.has(key) || !topKeys.has(key))) {
      data[currentSection][key] = parseScalar(value);
      continue;
    }
    data[key] = parseScalar(value);
    currentSection = null;
  }

  return data;
}

function parseScalar(value) {
  if (value === "") return null;
  if (value.startsWith("\"") && value.endsWith("\"")) {
    try {
      return JSON.parse(value);
    } catch {}
    return value.slice(1, -1).replace(/\\n/g, "\n");
  }
  if (value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1);
  }
  if (/^-?\d+(?:\.\d+)?$/.test(value)) return Number(value);
  if (value === "true") return true;
  if (value === "false") return false;
  return value;
}

function actorCropValues(actor) {
  const token = actor.token || {};
  const parts = String(token.crop || actor.crop || "").split(",").map((part) => Number(part.trim()));
  return {
    x: finiteOrFallback(token.cropX ?? actor.cropX ?? parts[0], 50),
    y: finiteOrFallback(token.cropY ?? actor.cropY ?? parts[1], 50),
    size: finiteOrFallback(token.cropSize ?? actor.cropSize ?? parts[2], 100),
  };
}

function parseHp(value) {
  const whole = String(value || "").match(/^\s*(-?\d+)\s*$/);
  if (whole) {
    const amount = Number(whole[1]);
    return { current: amount, max: amount };
  }
  const match = String(value || "").match(/(-?\d+)\s*\/\s*(\d+)/);
  return { current: match ? Number(match[1]) : null, max: match ? Number(match[2]) : null };
}

function compareSnapshotBlocks(left, right) {
  const timestampDelta = timestampValue(left.data?.timestamp) - timestampValue(right.data?.timestamp);
  if (timestampDelta) return timestampDelta;
  return left.index - right.index;
}

function compareActorSnapshot(left, right) {
  const timestampDelta = timestampValue(left.data?.timestamp) - timestampValue(right.data?.timestamp);
  if (timestampDelta) return timestampDelta;
  const originDelta = (SOURCE_PRIORITY.get(left.origin) ?? 0) - (SOURCE_PRIORITY.get(right.origin) ?? 0);
  if (originDelta) return originDelta;
  return left.index - right.index;
}

function hasActorLocation(actor) {
  return actor && (
    actor.position ||
    actor.grid_coord ||
    actor.gridCoord ||
    (actor.x !== undefined && actor.x !== null && actor.y !== undefined && actor.y !== null)
  );
}

function timestampValue(value) {
  if (value == null || value === "") return 0;
  if (typeof value === "number") return value;
  const numeric = Number(value);
  if (Number.isFinite(numeric)) return numeric;
  const parsed = Date.parse(String(value));
  return Number.isFinite(parsed) ? parsed : 0;
}

function splitCharacterSections(html) {
  const headingPattern = /<h2[^>]*>\s*([\s\S]*?)\s*<\/h2>/gi;
  const headings = [...String(html || "").matchAll(headingPattern)]
    .map((match) => ({
      index: match.index ?? 0,
      end: (match.index ?? 0) + match[0].length,
      name: stripTagsPreservingText(match[1]).trim(),
    }))
    .filter((heading) => heading.name && !isNonCharacterSection(heading.name));

  return headings.map((heading, index) => {
    const next = headings[index + 1];
    return {
      name: heading.name,
      html: String(html || "").slice(heading.end, next?.index ?? String(html || "").length),
    };
  });
}

function isNonCharacterSection(name) {
  return new Set(["actions", "действия"]).has(String(name || "").trim().toLowerCase());
}

function parseAvatarImages(html) {
  const avatarBlocks = [...String(html || "").matchAll(/<div\b[^>]*id\s*=\s*["'][^"']*panAvatarImage[^"']*["'][^>]*>([\s\S]*?)<\/div>/gi)]
    .map((match) => match[1]);
  return parseCharacterImages(avatarBlocks.join("\n"));
}

function findProfileBodyStart(html) {
  const markers = [
    "Внешность",
    "Характер",
    "История",
    "Навыки",
    "Инвентарь",
    "Appearance",
    "Personality",
    "History",
    "Skills",
    "Inventory",
  ];
  const indexes = markers.map((marker) => String(html || "").indexOf(marker)).filter((index) => index >= 0);
  return indexes.length ? Math.min(...indexes) : -1;
}

function parseCharacterImages(html) {
  return parseImages(html).filter((src) => {
    let url;
    try {
      url = new URL(src);
    } catch {
      return false;
    }
    if (!["http:", "https:"].includes(url.protocol)) return false;
    if (url.hostname === "l.dm.am") {
      return url.pathname.startsWith("/images/characters/") || url.pathname.startsWith("/images/modules/");
    }
    return /\.(?:avif|gif|jpe?g|png|webp)(?:$|[?#])/i.test(url.pathname + url.search);
  });
}

function parseImages(html) {
  const candidates = [
    ...[...String(html || "").matchAll(/<img\b[^>]*src\s*=\s*["']([^"']+)["'][^>]*>/gi)].map((match) => match[1]),
    ...[...String(html || "").matchAll(/<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>/gi)].map((match) => match[1]),
    ...[...String(html || "").matchAll(/url\((?:&quot;|["']?)([^)"']+)(?:&quot;|["']?)\)/gi)].map((match) => match[1]),
    ...[...String(html || "").matchAll(/data-full\s*=\s*["']([^"']+)["']/gi)].map((match) => match[1]),
    ...[...String(html || "").matchAll(/data-src\s*=\s*["']([^"']+)["']/gi)].map((match) => match[1]),
  ];
  return [...new Set(candidates.map((src) => absolutize(decodeHtml(src))))];
}

function extractHeadingText(html) {
  const content = textBetween(String(html || ""), "<h1", "</h1>");
  return content?.replace(/<[^>]+>/g, "").trim() ?? null;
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
  const start = source.indexOf(startToken);
  if (start < 0) return null;
  const contentStart = source.indexOf(">", start);
  const end = source.indexOf(endToken, contentStart);
  if (contentStart < 0 || end < 0) return null;
  return source.slice(contentStart + 1, end);
}

function extractElementById(html, id) {
  const idPattern = new RegExp(`\\bid\\s*=\\s*["']${escapeRegExp(id)}["']`, "i");
  const idMatch = String(html || "").match(idPattern);
  if (!idMatch || idMatch.index == null) return null;
  const start = String(html || "").lastIndexOf("<", idMatch.index);
  if (start < 0) return null;
  const startTag = String(html || "").slice(start).match(/^<([a-z][\w:-]*)\b[^>]*>/i);
  if (!startTag) return null;
  const tagName = startTag[1].toLowerCase();
  const tagPattern = new RegExp(`<\\/?${escapeRegExp(tagName)}\\b[^>]*>`, "gi");
  let depth = 0;
  for (const match of String(html || "").slice(start).matchAll(tagPattern)) {
    const tag = match[0];
    if (tag.startsWith("</")) {
      depth -= 1;
      if (depth === 0) return String(html || "").slice(start, start + (match.index ?? 0) + tag.length);
    } else if (!tag.endsWith("/>")) {
      depth += 1;
    }
  }
  return null;
}

function dedent(value) {
  const lines = String(value || "").replace(/\r/g, "").split("\n");
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  const nonEmpty = lines.filter((line) => line.trim());
  if (!nonEmpty.length) return "";
  const indent = Math.min(...nonEmpty.map((line) => line.match(/^\s*/)[0].length));
  return lines.map((line) => line.slice(indent)).join("\n");
}

function beginShapePath(ctx, shape, x, y, width, height) {
  ctx.beginPath();
  if (shape === "square") {
    ctx.rect(x, y, width, height);
    return;
  }
  ctx.arc(x + width / 2, y + height / 2, Math.min(width, height) / 2, 0, Math.PI * 2);
}

function beginShapeStroke(ctx, shape, centerX, centerY, size, inset) {
  ctx.beginPath();
  if (shape === "square") {
    const half = Math.max(1, size / 2 - inset);
    ctx.rect(centerX - half, centerY - half, half * 2, half * 2);
    return;
  }
  const radius = Math.max(1, size / 2 - inset);
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
}

function normalizeSceneEnvironment(environment) {
  if (!environment) {
    return { width: 1600, height: 1000, grid: { type: "free" } };
  }
  if (environment.width && environment.height) return environment;
  const size = parseCanvasSize(environment.canvas);
  return {
    ...environment,
    width: size.width,
    height: size.height,
    grid: environment.grid || { type: "free" },
  };
}

function columnLabel(index) {
  let value = "";
  let n = index + 1;
  while (n > 0) {
    n -= 1;
    value = String.fromCharCode(65 + (n % 26)) + value;
    n = Math.floor(n / 26);
  }
  return value;
}

function initials(value) {
  return String(value || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "?";
}

function finiteOrNull(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function finiteOrFallback(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function finiteOrValue(value) {
  if (value === null || value === undefined || value === "") return value ?? null;
  const number = Number(value);
  return Number.isFinite(number) ? number : value;
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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

function compactFields(value) {
  if (Array.isArray(value)) {
    return value.map((item) => compactFields(item)).filter((item) => item !== undefined);
  }
  if (!value || typeof value !== "object") return value;
  const entries = Object.entries(value)
    .map(([key, entryValue]) => [key, compactFields(entryValue)])
    .filter(([, entryValue]) => entryValue !== null && entryValue !== undefined && !(typeof entryValue === "object" && !Array.isArray(entryValue) && !Object.keys(entryValue).length));
  return Object.fromEntries(entries);
}

function toSceneEnvironment(environment) {
  if (!environment) return null;
  const compact = compactFields(environment);
  if (environment.background) {
    compact.background = { url: environment.background.url ?? null };
  }
  return compact;
}

function toSceneActor(actor) {
  if (!actor) return null;
  const compact = compactFields(actor);
  if (compact.grid_coord && compact.position === compact.grid_coord) {
    delete compact.position;
  }
  return compact;
}

function collectImages(parsed) {
  const images = new Map();

  for (const character of parsed.characters || []) {
    for (const url of character.avatars || []) {
      images.set(url, {
        url,
        kind: "character-avatar",
        owner: character.name,
      });
    }
    for (const url of character.profileImages || []) {
      images.set(url, {
        url,
        kind: "character-profile-image",
        owner: character.name,
      });
    }
  }

  for (const environment of parsed.environments || []) {
    const url = environment.data?.background?.url;
    if (url) {
      images.set(url, {
        url,
        kind: "environment-background",
        owner: environment.data?.name || null,
      });
    }
  }

  for (const actor of parsed.actors || []) {
    const url = actor.data?.token?.url || actor.data?.url;
    if (url) {
      images.set(url, {
        url,
        kind: "actor-token",
        owner: actor.data?.id || actor.data?.name || actor.data?.character || null,
      });
    }
  }

  return [...images.values()];
}
