import { describe, expect, it } from "vitest";
import { buildScene, detectPageType, parseLdmPage, parseProfiles, parseRoom, parseTabletopBlocks } from "../src/parser.js";
import { stringifyActorBlock } from "../public/tabletop.js";

describe("parseProfiles", () => {
  it("separates character avatars from profile images", () => {
    const html = `
      <h2>Maria Blueprint Swan</h2>
      Pending
      <div id="mainContent_gwPlayersMaster_panAvatarImage_0">
        <img id="mainContent_gwPlayersMaster_imgAvatar_0" src="images/characters/a1.png">
        <img id="mainContent_gwPlayersMaster_imgExtraAvatar1_0" src="images/characters/a2.png">
        <img id="mainContent_gwPlayersMaster_imgExtraAvatar2_0" src="images/characters/a3.png">
      </div>
      Author:&nbsp;<a>roloroma</a>
      Appearance
      <div class="dmtxt">
        <div class="p">
          <img src="https://i.imgur.com/p1.png">
          <img src="https://i.imgur.com/p2.png">
          {TT_ACTOR}
          id: blueprint
          name: Maria Blueprint Swan
          ac: 16
          token:
          url: https://i.imgur.com/p1.png
          {TT_ACTOR_END}
        </div>
      </div>
      <img src="https://mc.yandex.ru/watch/219564">
      <h2>Iren Lion</h2>
      <img src="/images/characters/i1.png">
      Author:&nbsp;<a>Other</a>
      <img src="/images/modules/i1.png">
      <h2>Actions</h2>
      <img src="/images/closeIcon.svg">
    `;

    const result = parseProfiles(html, "13419");
    const blueprint = result.characters.find((character) => character.name === "Maria Blueprint Swan");

    expect(blueprint.avatars).toEqual([
      "https://l.dm.am/images/characters/a1.png",
      "https://l.dm.am/images/characters/a2.png",
      "https://l.dm.am/images/characters/a3.png",
    ]);
    expect(blueprint.profileImages).toEqual([
      "https://i.imgur.com/p1.png",
      "https://i.imgur.com/p2.png",
    ]);
    expect(blueprint.actors).toEqual([
      {
        id: "blueprint",
        character: "Maria Blueprint Swan",
        name: "Maria Blueprint Swan",
        ac: 16,
        token: { url: "https://i.imgur.com/p1.png" },
      },
    ]);
    expect(result.characters.map((character) => character.name)).not.toContain("Actions");
  });
});

describe("tabletop blocks", () => {
  it("detects room and profiles pages and labels actor origins", () => {
    const profilesHtml = `
      <h1>Profiles</h1>
      <h2>Maria Blueprint Swan</h2>
      Appearance
      {TT_ACTOR}
      id: blueprint
      {TT_ACTOR_END}
    `;
    const roomHtml = `
      <h1>Room</h1>
      <div class="post">
        {TT_ACTOR}
        id: from-post
        position: A1
        {TT_ACTOR_END}
      </div>
      <div id="playersDescDiv">
        {TT_ACTOR}
        id: from-profile
        position: B2
        {TT_ACTOR_END}
      </div>
    `;

    expect(detectPageType(profilesHtml)).toBe("profiles");
    expect(detectPageType(roomHtml)).toBe("room");

    const profilesPage = parseLdmPage(profilesHtml, { moduleId: "1" });
    expect(profilesPage.actors.map((block) => block.origin)).toEqual(["profiles-profile"]);

    const roomPage = parseLdmPage(roomHtml, { moduleId: "1", roomId: "2" });
    expect(roomPage.actors.map((block) => [block.data.id, block.origin])).toEqual([
      ["from-post", "room-post"],
      ["from-profile", "room-profile"],
    ]);
  });

  it("uses latest environment and latest actor snapshot by id", () => {
    const blocks = parseTabletopBlocks(`
      {TT_ENVIRONMENT}
      name: Old map
      {TT_ENVIRONMENT_END}

      {TT_ACTOR}
      id: hero
      position: A1
      {TT_ACTOR_END}

      {TT_ENVIRONMENT}
      name: New map
      {TT_ENVIRONMENT_END}

      {TT_ACTOR}
      id: hero
      position: B2
      {TT_ACTOR_END}
    `);

    expect(buildScene(blocks)).toEqual({
      environment: { name: "New map" },
      actors: [{ id: "hero", position: "B2" }],
    });
  });

  it("parses blocks after l.dm.am strips indentation", () => {
    const blocks = parseTabletopBlocks(`
      {TT_ENVIRONMENT}
      name: Test square
      canvas: 1200x800
      background:
      url:
      grid:
      type: square
      cell: 64
      marginH: 32
      marginV: 32
      {TT_ENVIRONMENT_END}
      {TT_ACTOR}
      id: alice
      type: PC
      character: Alice Test
      position: C4
      size: 1x1
      bars:
      hp: 12/12
      focus: 3/5
      action: Watching the square.
      token:
      source: character-avatar
      avatarIndex: 2
      placeholder: AT
      color: "#2f6fed"
      border: solid
      crop: 0,0,100,100
      {TT_ACTOR_END}
    `);

    expect(buildScene(blocks)).toEqual({
      environment: {
        name: "Test square",
        canvas: "1200x800",
        background: { url: null },
        grid: { type: "square", cell: 64, marginH: 32, marginV: 32 },
      },
      actors: [
        {
          id: "alice",
          type: "PC",
          character: "Alice Test",
          position: "C4",
          size: "1x1",
          bars: { hp: "12/12", focus: "3/5" },
          action: "Watching the square.",
          token: {
            source: "character-avatar",
            avatarIndex: 2,
            placeholder: "AT",
            color: "#2f6fed",
            border: "solid",
            crop: "0,0,100,100",
          },
        },
      ],
    });
  });

  it("uses actor timestamps relative to the latest environment", () => {
    const blocks = [
      ...parseTabletopBlocks(`
        {TT_ENVIRONMENT}
        name: New scene
        timestamp: 10
        {TT_ENVIRONMENT_END}
      `),
      ...parseTabletopBlocks(`
        {TT_ACTOR}
        id: hero
        timestamp: 9
        position: A1
        {TT_ACTOR_END}
      `),
      ...parseTabletopBlocks(`
        {TT_ACTOR}
        id: hero
        timestamp: 10
        position: B2
        {TT_ACTOR_END}
      `, "profile"),
    ];

    expect(buildScene(blocks)).toEqual({
      environment: { name: "New scene", timestamp: 10 },
      actors: [{ id: "hero", timestamp: 10, position: "B2" }],
    });
  });

  it("prefers room actors over profile actors with equal timestamps", () => {
    const blocks = [
      ...parseTabletopBlocks(`
        {TT_ENVIRONMENT}
        timestamp: 10
        {TT_ENVIRONMENT_END}
      `),
      ...parseTabletopBlocks(`
        {TT_ACTOR}
        id: hero
        timestamp: 10
        position: A1
        {TT_ACTOR_END}
      `, "profile"),
      ...parseTabletopBlocks(`
        {TT_ACTOR}
        id: hero
        timestamp: 10
        position: C3
        {TT_ACTOR_END}
      `, "room"),
    ];

    expect(buildScene(blocks).actors).toEqual([{ id: "hero", timestamp: 10, position: "C3" }]);
  });

  it("keeps profile actors without scene coordinates out of the scene", () => {
    const blocks = [
      ...parseTabletopBlocks(`
        {TT_ENVIRONMENT}
        timestamp: 10
        {TT_ENVIRONMENT_END}
      `),
      ...parseTabletopBlocks(`
        {TT_ACTOR}
        id: dante
        timestamp: 10
        name: Dante Torodogo
        {TT_ACTOR_END}
      `, "profile"),
    ];

    expect(buildScene(blocks).actors).toEqual([]);
  });

  it("preserves actor deleted markers and visual fields", () => {
    const blocks = parseTabletopBlocks(`
      {TT_ACTOR}
      id: old-token
      timestamp: 12
      grid_coord: AA20
      size: 0.5
      deleted: true
      ac: 17
      info: Removed from the current scene.
      token:
      ribbon: "#000000"
      ribbonVisible: false
      borderStyle: dashed
      borderWidth: 6
      borderPaint: gradient
      borderColorA: "#20252c"
      borderColorB: "#f7d774"
      borderDirection: bottom-left-top-right
      {TT_ACTOR_END}
    `);

    expect(buildScene(blocks).actors).toEqual([
      {
        id: "old-token",
        timestamp: 12,
        grid_coord: "AA20",
        size: 0.5,
        deleted: true,
        ac: 17,
        info: "Removed from the current scene.",
        ribbon: "#000000",
        ribbonVisible: false,
        borderStyle: "dashed",
        borderWidth: 6,
        borderPaint: "gradient",
        borderColorA: "#20252c",
        borderColorB: "#f7d774",
        borderDirection: "bottom-left-top-right",
        token: {
          ribbon: "#000000",
          ribbonVisible: false,
          borderStyle: "dashed",
          borderWidth: 6,
          borderPaint: "gradient",
          borderColorA: "#20252c",
          borderColorB: "#f7d774",
          borderDirection: "bottom-left-top-right",
        },
      },
    ]);
  });

  it("reads profile actor blocks embedded in room player descriptions", () => {
    const result = parseRoom(`
      <h1>Room</h1>
      <div class="post">
        {TT_ENVIRONMENT}
        timestamp: 20
        {TT_ENVIRONMENT_END}
        {TT_ACTOR}
        id: hero
        timestamp: 20
        position: D4
        {TT_ACTOR_END}
      </div>
      <div id="playersDescDiv">
        <div>
          <div>
            {TT_ACTOR}
            id: hero
            timestamp: 20
            position: B2
            {TT_ACTOR_END}
          </div>
          <div>
            {TT_ACTOR}
            id: sidekick
            timestamp: 20
            position: A1
            {TT_ACTOR_END}
          </div>
        </div>
      </div>
    `, "13434", "89215");

    expect(result.scene).toEqual({
      environment: { timestamp: 20 },
      actors: [
        { id: "hero", timestamp: 20, position: "D4" },
        { id: "sidekick", timestamp: 20, position: "A1" },
      ],
    });
  });

  it("exports direct token url from top-level imageUrl", () => {
    const yaml = stringifyActorBlock({
      id: "scene-token",
      name: "Scene Token",
      imageUrl: "https://example.com/token.png",
      placeholder: "ST",
    });

    expect(yaml).toContain("source: url");
    expect(yaml).toContain("url: https://example.com/token.png");
  });

  it("unescapes quoted newlines in actor text fields", () => {
    const scene = buildScene(parseTabletopBlocks(`
      {TT_ACTOR}
      id: goblin
      position: A1
      action: "Line one\\nLine two"
      {TT_ACTOR_END}
    `));

    expect(scene.actors).toEqual([
      {
        id: "goblin",
        position: "A1",
        action: "Line one\nLine two",
      },
    ]);
  });
});
