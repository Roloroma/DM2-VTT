# DM2 VTT

DM2 VTT is a lightweight browser VTT for public forum games on `l.dm.am`.

The app reads public room and profile pages, reconstructs the latest scene snapshot from tabletop blocks, lets you edit the scene locally, and generates forum-ready output for the next post.

This is not a realtime multiplayer tabletop. The forum remains the source of truth.

## What It Does

- Loads a public `l.dm.am` room and reconstructs the latest scene
- Loads character profile pages and imports PC tokens
- Displays a map with grid, tokens, HP, AC, names, and action labels
- Lets you move, edit, add, copy, paste, and remove tokens locally
- Exports scene updates as forum-ready text
- Can generate self-contained ZIP scene links that open without querying `l.dm.am`

## What It Does Not Do

- No login
- No cookies or session forwarding
- No private room access
- No realtime sync between players

## Supported Block Format

### Environment

```text
{TT_ENVIRONMENT}
name: Harbor Warehouse
canvas: 1600x1000
timestamp: 2026-05-16T15:44:51.395Z
scale: 5
unit: ft.
background:
  url: https://example.com/map.jpg
grid:
  type: square
  cell: 70
  marginH: 18
  marginV: 24
{TT_ENVIRONMENT_END}
```

### Actor

```text
{TT_ACTOR}
id: blueprint
timestamp: 2026-05-16T15:44:51.395Z
type: PC
character: Maria Blueprint Swan
name: Maria Blueprint Swan
grid_coord: G6
size: 1
deleted: false
ac: 16
action: Covers the passage with a light shield.
bars:
  hp: 10/10
token:
  source: url
  url: https://example.com/token.png
  placeholder: MB
  color: "#2f6fed"
  shape: circle
  cropX: 50
  cropY: 50
  cropSize: 100
  rotation: 0
  ribbonVisible: false
  borderStyle: solid
  borderWidth: 7
  borderPaint: solid
  borderColorA: "#20252c"
{TT_ACTOR_END}
```

## How Snapshot Parsing Works

- Latest environment block wins
- Latest actor block by `id` wins
- The app works only with the pages it actually loaded
- A room load currently fetches one public room page, not full room pagination

## Using the App

### 1. Load a Room

Open the app and paste a public room URL like:

```text
https://l.dm.am/Session.aspx?module=13419&room=89215
```

Then press `Load Scene`.

The app will:
- fetch the public room page
- parse scene blocks from posts
- parse actor blocks from the room profile area
- open the scene in VTT mode

### 2. Import PCs

Use `Import PC` in the VTT.

If the current scene came from a room URL, the app already knows the module.  
If not, it will ask for a module URL or module id and then load public character profiles.

### 3. Create or Edit Tokens

You can:
- create new scene tokens
- import a token from YAML
- edit token settings
- drag tokens on the map
- copy and paste tokens

### 4. Export Back to the Forum

Open `Export Scene`.

Available modes:
- `Diff YAML` - only changed scene data
- `Full YAML` - full current snapshot
- `ZIP Link` - self-contained compressed scene link

Normal export format:

```text
Сцена: [link]<scene link>[/link]
[spoiler]<yaml>[/spoiler]
```

If `ZIP Link` is enabled:
- the export contains only the scene link
- the link includes a compressed full scene snapshot
- opening that link restores the scene without querying `l.dm.am`

If the ZIP link becomes longer than 2000 characters, the app shows a warning that the link may be unreliable.

## Room Links and ZIP Links

### Room Link

```text
/scene?module=13419&room=89215
```

This opens the app and loads the scene from the public room page.

### ZIP Scene Link

```text
/scene?z1=...
```

This opens the app and restores a compressed full scene snapshot directly from the URL.

## Local Development

Requirements:
- Node.js
- npm

Install dependencies:

```bash
npm install
```

Start the local Worker:

```bash
npm run dev
```

Run tests:

```bash
npm test
```

## Deploying to Cloudflare Workers

This project uses:
- one Cloudflare Worker
- Workers Static Assets for the frontend

### Deploy

```bash
npm install
npm test
npx wrangler login
npm run deploy
```

The app name is defined in [wrangler.toml](./wrangler.toml).

## Project Structure

```text
public/
  app.js            Frontend UI and VTT logic
  index.html        App shell
  scene-codec.js    ZIP scene link codec
  styles.css        Styles

src/
  parser.js         Public page parsing
  worker.js         Cloudflare Worker API

test/
  parser.test.js
  scene-codec.test.js
```

## Safety Notes

- The app is designed for public `l.dm.am` pages only
- It does not use player credentials
- It does not attempt to access private content
- Cached upstream responses should still be treated as public forum data

## License

Add a license file before publishing the public mirror.
