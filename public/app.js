import {
  ActorDisplay,
  buildScene,
  normalizeDisplayActor,
  parseActorBlock,
  parseCanvasSize as sharedParseCanvasSize,
  parseEnvironmentBlock,
  parseTabletopBlocks,
  stringifyActorBlock,
  stringifyEnvironmentBlock,
} from './tabletop.js';
import {
  buildSceneZipUrl,
  readSceneZipFromUrl,
  zipLinkWarning,
} from './scene-codec.js';

const state = {
      mode: 'pc',
      profiles: [],
      profilesLoaded: false,
      imageUrl: '',
      image: null,
      environmentImage: null,
      environmentImageUrl: '',
      environmentAspectLocked: false,
      environmentAspectRatio: 1600 / 1000,
      syncingEnvironmentSize: false,
      environmentPreview: {
        transform: { scale: 1, offsetX: 0, offsetY: 0 },
        cameraTouched: false,
        panning: false,
        panPointerId: null,
        panOrigin: null,
        sourceWidth: 1600,
        sourceHeight: 1000,
      },
      currentModuleId: null,
      currentRoomId: null,
      vtt: {
        environment: null,
        tokens: [],
        profileActors: [],
        images: new Map(),
        selectedTokenId: null,
        focusedTokenId: null,
        draggingTokenId: null,
        dragOffset: { x: 0, y: 0 },
        tool: 'select',
        gridLock: true,
        ruler: null,
        transform: { scale: 1, offsetX: 0, offsetY: 0 },
        tokenDraftImage: null,
        cameraTouched: false,
        panning: false,
        panPointerId: null,
        panOrigin: null,
        environmentDirty: false,
      }
    };
    const els = {
      views: document.querySelectorAll('.view'),
      viewButtons: document.querySelectorAll('[data-view]'),
      menuView: document.querySelector('#menuView'),
      environmentView: document.querySelector('#environmentView'),
      tokenView: document.querySelector('#tokenView'),
      environmentName: document.querySelector('#environmentName'),
      environmentBackgroundUrl: document.querySelector('#environmentBackgroundUrl'),
      environmentImportSize: document.querySelector('#environmentImportSize'),
      environmentCanvasWidth: document.querySelector('#environmentCanvasWidth'),
      environmentCanvasHeight: document.querySelector('#environmentCanvasHeight'),
      environmentAspectLock: document.querySelector('#environmentAspectLock'),
      environmentGridType: document.querySelector('#environmentGridType'),
      environmentGridFields: document.querySelector('#environmentGridFields'),
      environmentCell: document.querySelector('#environmentCell'),
      environmentMarginH: document.querySelector('#environmentMarginH'),
      environmentMarginV: document.querySelector('#environmentMarginV'),
      environmentTimestamp: document.querySelector('#environmentTimestamp'),
      environmentScale: document.querySelector('#environmentScale'),
      environmentUnit: document.querySelector('#environmentUnit'),
      environmentYamlButton: document.querySelector('#environmentYamlButton'),
      environmentImportButton: document.querySelector('#environmentImportButton'),
      environmentOpenVttButton: document.querySelector('#environmentOpenVttButton'),
      environmentYamlOutput: document.querySelector('#environmentYamlOutput'),
      environmentStatus: document.querySelector('#environmentStatus'),
      environmentCanvas: document.querySelector('#environmentCanvas'),
      environmentImportModal: document.querySelector('#environmentImportModal'),
      environmentImportText: document.querySelector('#environmentImportText'),
      cancelEnvironmentImport: document.querySelector('#cancelEnvironmentImport'),
      confirmEnvironmentImport: document.querySelector('#confirmEnvironmentImport'),
      environmentImportStatus: document.querySelector('#environmentImportStatus'),
      roomUrl: document.querySelector('#roomUrl'),
      loadSceneButton: document.querySelector('#loadSceneButton'),
      vttCanvas: document.querySelector('#vttCanvas'),
      vttBackToMenu: document.querySelector('#vttBackToMenu'),
      vttImportToken: document.querySelector('#vttImportToken'),
      vttImportPc: document.querySelector('#vttImportPc'),
      vttCreateToken: document.querySelector('#vttCreateToken'),
      vttRulerTool: document.querySelector('#vttRulerTool'),
      vttGridLock: document.querySelector('#vttGridLock'),
      vttRulerType: document.querySelector('#vttRulerType'),
      vttRulerColor: document.querySelector('#vttRulerColor'),
      vttConeAngle: document.querySelector('#vttConeAngle'),
      vttLineWidth: document.querySelector('#vttLineWidth'),
      vttShowNames: document.querySelector('#vttShowNames'),
      vttShowHp: document.querySelector('#vttShowHp'),
      vttShowAc: document.querySelector('#vttShowAc'),
      vttShowDeleted: document.querySelector('#vttShowDeleted'),
      vttExportChangedActors: document.querySelector('#vttExportChangedActors'),
      vttRulerReadout: document.querySelector('#vttRulerReadout'),
      vttExportModal: document.querySelector('#vttExportModal'),
      vttExportDiff: document.querySelector('#vttExportDiff'),
      vttExportFull: document.querySelector('#vttExportFull'),
      vttExportZipLink: document.querySelector('#vttExportZipLink'),
      vttExportText: document.querySelector('#vttExportText'),
      cancelVttExport: document.querySelector('#cancelVttExport'),
      copyVttExport: document.querySelector('#copyVttExport'),
      vttExportStatus: document.querySelector('#vttExportStatus'),
      vttTokenListBody: document.querySelector('#vttTokenListBody'),
      importTokenModal: document.querySelector('#importTokenModal'),
      importTokenText: document.querySelector('#importTokenText'),
      cancelImportToken: document.querySelector('#cancelImportToken'),
      confirmImportToken: document.querySelector('#confirmImportToken'),
      importTokenStatus: document.querySelector('#importTokenStatus'),
      importPcModal: document.querySelector('#importPcModal'),
      importPcSelect: document.querySelector('#importPcSelect'),
      cancelImportPc: document.querySelector('#cancelImportPc'),
      confirmImportPc: document.querySelector('#confirmImportPc'),
      importPcStatus: document.querySelector('#importPcStatus'),
      sceneTokenModal: document.querySelector('#sceneTokenModal'),
      sceneTokenName: document.querySelector('#sceneTokenName'),
      sceneTokenImageUrl: document.querySelector('#sceneTokenImageUrl'),
      sceneTokenPlaceholder: document.querySelector('#sceneTokenPlaceholder'),
      sceneTokenSize: document.querySelector('#sceneTokenSize'),
      sceneTokenHp: document.querySelector('#sceneTokenHp'),
      sceneTokenAc: document.querySelector('#sceneTokenAc'),
      sceneTokenAction: document.querySelector('#sceneTokenAction'),
      sceneTokenInfo: document.querySelector('#sceneTokenInfo'),
      sceneTokenCropX: document.querySelector('#sceneTokenCropX'),
      sceneTokenCropY: document.querySelector('#sceneTokenCropY'),
      sceneTokenCropSize: document.querySelector('#sceneTokenCropSize'),
      sceneTokenRotation: document.querySelector('#sceneTokenRotation'),
      sceneTokenColor: document.querySelector('#sceneTokenColor'),
      sceneTokenBorderStyle: document.querySelector('#sceneTokenBorderStyle'),
      sceneTokenBorderWidth: document.querySelector('#sceneTokenBorderWidth'),
      sceneTokenBorderPaint: document.querySelector('#sceneTokenBorderPaint'),
      sceneTokenBorderColorA: document.querySelector('#sceneTokenBorderColorA'),
      sceneTokenBorderColorB: document.querySelector('#sceneTokenBorderColorB'),
      sceneTokenBorderDirection: document.querySelector('#sceneTokenBorderDirection'),
      sceneTokenShape: document.querySelector('#sceneTokenShape'),
      sceneTokenPreview: document.querySelector('#sceneTokenPreview'),
      cancelSceneToken: document.querySelector('#cancelSceneToken'),
      addSceneToken: document.querySelector('#addSceneToken'),
      tokenSettingsModal: document.querySelector('#tokenSettingsModal'),
      settingsName: document.querySelector('#settingsName'),
      settingsTimestamp: document.querySelector('#settingsTimestamp'),
      settingsSize: document.querySelector('#settingsSize'),
      settingsAc: document.querySelector('#settingsAc'),
      settingsHpCurrent: document.querySelector('#settingsHpCurrent'),
      settingsHpMax: document.querySelector('#settingsHpMax'),
      settingsBarrier: document.querySelector('#settingsBarrier'),
      settingsAction: document.querySelector('#settingsAction'),
      settingsInfo: document.querySelector('#settingsInfo'),
      settingsRibbon: document.querySelector('#settingsRibbon'),
      settingsRibbonVisible: document.querySelector('#settingsRibbonVisible'),
      settingsShape: document.querySelector('#settingsShape'),
      settingsBorderStyle: document.querySelector('#settingsBorderStyle'),
      settingsBorderWidth: document.querySelector('#settingsBorderWidth'),
      settingsBorderPaint: document.querySelector('#settingsBorderPaint'),
      settingsBorderColorA: document.querySelector('#settingsBorderColorA'),
      settingsBorderColorB: document.querySelector('#settingsBorderColorB'),
      settingsBorderDirection: document.querySelector('#settingsBorderDirection'),
      settingsDeleted: document.querySelector('#settingsDeleted'),
      copyTokenSettings: document.querySelector('#copyTokenSettings'),
      deleteTokenSettings: document.querySelector('#deleteTokenSettings'),
      cancelTokenSettings: document.querySelector('#cancelTokenSettings'),
      saveTokenSettings: document.querySelector('#saveTokenSettings'),
      pcTab: document.querySelector('#pcTab'),
      npcTab: document.querySelector('#npcTab'),
      pcFields: document.querySelector('#pcFields'),
      npcFields: document.querySelector('#npcFields'),
      gameUrl: document.querySelector('#gameUrl'),
      loadProfiles: document.querySelector('#loadProfiles'),
      characterSelect: document.querySelector('#characterSelect'),
      imageSelect: document.querySelector('#imageSelect'),
      pcImageSource: document.querySelector('#pcImageSource'),
      pcCustomImageFields: document.querySelector('#pcCustomImageFields'),
      pcCustomImageUrl: document.querySelector('#pcCustomImageUrl'),
      loadPcCustomImage: document.querySelector('#loadPcCustomImage'),
      npcImageUrl: document.querySelector('#npcImageUrl'),
      loadNpcImage: document.querySelector('#loadNpcImage'),
      actorName: document.querySelector('#actorName'),
      actorSize: document.querySelector('#actorSize'),
      actorHp: document.querySelector('#actorHp'),
      actorAc: document.querySelector('#actorAc'),
      actorBarrier: document.querySelector('#actorBarrier'),
      actorAction: document.querySelector('#actorAction'),
      actorInfo: document.querySelector('#actorInfo'),
      placeholder: document.querySelector('#placeholder'),
      outputSize: document.querySelector('#outputSize'),
      cropX: document.querySelector('#cropX'),
      cropY: document.querySelector('#cropY'),
      cropSize: document.querySelector('#cropSize'),
      rotation: document.querySelector('#rotation'),
      flipX: document.querySelector('#flipX'),
      flipY: document.querySelector('#flipY'),
      shape: document.querySelector('#shape'),
      borderStyle: document.querySelector('#borderStyle'),
      borderWidth: document.querySelector('#borderWidth'),
      borderPaint: document.querySelector('#borderPaint'),
      gradientDirection: document.querySelector('#gradientDirection'),
      borderColor: document.querySelector('#borderColor'),
      borderColorB: document.querySelector('#borderColorB'),
      fillColor: document.querySelector('#fillColor'),
      download: document.querySelector('#download'),
      yamlButton: document.querySelector('#yamlButton'),
      yamlOutput: document.querySelector('#yamlOutput'),
      status: document.querySelector('#status'),
      canvas: document.querySelector('#tokenCanvas'),
      sourcePreview: document.querySelector('#sourcePreview')
    };

    function setStatus(text, isError) {
      els.status.textContent = text || '';
      els.status.classList.toggle('error', Boolean(isError));
    }

    function setEnvironmentStatus(text, isError) {
      els.environmentStatus.textContent = text || '';
      els.environmentStatus.classList.toggle('error', Boolean(isError));
    }

    const DEBUG_PREFIX = '[TTRPG Forum Table]';
    const STORAGE_KEYS = {
      lastRoomUrl: 'ttrpg-last-room-url',
      lastModuleUrl: 'ttrpg-last-module-url',
    };

    function debugLog(event, data) {
      console.debug(DEBUG_PREFIX, event, data);
    }

    function debugWarn(event, data) {
      console.warn(DEBUG_PREFIX, event, data);
    }

    function logParserInfo(parserInfo) {
      if (!parserInfo) return;
      console.info(DEBUG_PREFIX, 'parser.info', parserInfo);
    }

    function summarizeCharacters(characters) {
      return (characters || []).map((character) => ({
        name: character.name,
        avatars: character.avatars?.length || 0,
        profileImages: character.profileImages?.length || 0,
        actors: character.actors?.length || 0,
        actorIds: (character.actors || []).map((actor) => actor.id || actor.name || actor.character || null).filter(Boolean),
      }));
    }

    function summarizeBlocks(blocks) {
      return (blocks || []).reduce((summary, block) => {
        const key = (block.source || 'unknown') + ':' + (block.type || 'unknown');
        summary[key] = (summary[key] || 0) + 1;
        return summary;
      }, {});
    }

    function showView(viewId) {
      for (const view of els.views) view.classList.toggle('active', view.id === viewId);
      if (viewId === 'tokenView' && !state.profilesLoaded && extractModuleId(els.gameUrl.value)) loadProfiles();
      if (viewId === 'environmentView') drawEnvironmentPreview();
      if (viewId === 'vttView') {
        resizeVttCanvas();
        drawVtt();
      }
    }

    function extractModuleId(value) {
      const direct = String(value).match(/(?:module=|module\/)(\d+)/i);
      if (direct) return direct[1];
      const numeric = String(value).match(/^\s*(\d+)\s*$/);
      return numeric ? numeric[1] : null;
    }

    function proxied(url) {
      return '/api/image?url=' + encodeURIComponent(url);
    }

    function loadStoredText(key) {
      try {
        return localStorage.getItem(key) || '';
      } catch {
        return '';
      }
    }

    function storeText(key, value) {
      try {
        if (value) localStorage.setItem(key, value);
      } catch {}
    }

    function setMode(mode) {
      state.mode = mode;
      els.pcTab.setAttribute('aria-pressed', mode === 'pc' ? 'true' : 'false');
      els.npcTab.setAttribute('aria-pressed', mode === 'npc' ? 'true' : 'false');
      els.pcFields.classList.toggle('hidden', mode !== 'pc');
      els.npcFields.classList.toggle('hidden', mode !== 'npc');
      if (mode === 'npc') {
        loadImage(els.npcImageUrl.value.trim());
      } else {
        updatePcImage();
      }
    }

    async function loadProfiles() {
      const moduleUrl = els.gameUrl.value.trim();
      const moduleId = extractModuleId(moduleUrl);
      if (!moduleId) {
        setStatus('Module id not found.', true);
        return;
      }
      storeText(STORAGE_KEYS.lastModuleUrl, moduleUrl);
      state.currentModuleId = moduleId;
      setStatus('Loading characters...');
      els.loadProfiles.disabled = true;
      debugLog('dm.loadProfiles.start', { moduleId });
      try {
        const response = await fetch('/api/module/' + encodeURIComponent(moduleId) + '/profiles');
        const payload = await response.json();
        if (!response.ok || payload.error) throw new Error(payload.message || payload.error || 'Request failed');
        state.profiles = payload.characters || [];
        state.profilesLoaded = true;
        logParserInfo(payload.parserInfo);
        debugLog('dm.loadProfiles.result', {
          moduleId,
          characters: state.profiles.length,
          summary: summarizeCharacters(state.profiles),
        });
        fillCharacters();
        setStatus(state.profiles.length ? 'Characters loaded.' : 'No character images found.');
      } catch (error) {
        debugWarn('dm.loadProfiles.error', { moduleId, message: error.message });
        setStatus(error.message, true);
      } finally {
        els.loadProfiles.disabled = false;
      }
    }

    function fillCharacters() {
      els.characterSelect.innerHTML = '';
      for (const character of state.profiles) {
        const option = document.createElement('option');
        option.value = character.name;
        option.textContent = character.name;
        els.characterSelect.append(option);
      }
      fillImages();
    }

    function selectedCharacter() {
      return state.profiles.find((character) => character.name === els.characterSelect.value);
    }

    function normalizedKey(value) {
      return String(value || '').trim().toLowerCase();
    }

    function actorForCharacter(character) {
      if (!character) return null;
      const directActor = character.actors?.[0];
      if (directActor) return directActor;
      const characterName = normalizedKey(character.name);
      return state.profiles
        .flatMap((profile) => profile.actors || [])
        .find((actor) => {
          const candidates = [actor.character, actor.name, actor.id].map(normalizedKey);
          return candidates.includes(characterName);
        }) || null;
    }

    function imageUrlForActor(actor, character = selectedCharacter()) {
      const token = actor?.token || {};
      if (token.url || actor?.url) return token.url || actor.url;
      const source = token.source || actor?.source || '';
      const genericIndex = token.index ?? actor?.index;
      const avatarIndex = Number(token.avatarIndex ?? actor?.avatarIndex ?? (source === 'character-avatar' ? genericIndex : undefined));
      const imageIndex = Number(token.imageIndex ?? actor?.imageIndex ?? (source === 'character-profile-image' ? genericIndex : undefined));
      if (character && (source === 'character-avatar' || Number.isFinite(avatarIndex))) {
        return character.avatars?.[(Number.isFinite(avatarIndex) ? avatarIndex : 1) - 1] || '';
      }
      if (character && (source === 'character-profile-image' || Number.isFinite(imageIndex))) {
        return character.profileImages?.[(Number.isFinite(imageIndex) ? imageIndex : 1) - 1] || '';
      }
      return '';
    }

    function characterForActor(actor) {
      if (!actor) return null;
      const actorKey = normalizedKey(actor.character || actor.name || actor.id);
      if (!actorKey) return null;
      return state.profiles.find((character) => {
        const keys = [character.name, character.id].map(normalizedKey);
        return keys.includes(actorKey);
      }) || null;
    }

    function materializeActorImageUrl(actor) {
      if (!actor) return actor;
      const token = actor.token || {};
      if (token.url || actor.url) return actor;
      const imageUrl = imageUrlForActor(actor, characterForActor(actor));
      if (!imageUrl) return actor;
      return {
        ...actor,
        token: {
          ...token,
          source: 'url',
          url: imageUrl,
        },
      };
    }

    function fillImages() {
      const character = selectedCharacter();
      els.imageSelect.innerHTML = '';
      if (!character) {
        loadImage('');
        return;
      }
      const items = [
        ...character.avatars.map((url, index) => ({ url, label: 'Avatar ' + (index + 1), source: 'character-avatar', index: index + 1 })),
        ...character.profileImages.map((url, index) => ({ url, label: 'Profile image ' + (index + 1), source: 'character-profile-image', index: index + 1 }))
      ];
      for (const item of items) {
        const option = document.createElement('option');
        option.value = item.url;
        option.textContent = item.label;
        option.dataset.source = item.source;
        option.dataset.index = String(item.index);
        els.imageSelect.append(option);
      }
      const initials = character.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
      if (initials) els.placeholder.value = initials;
      applySelectedProfileActor();
      updatePcImage();
    }

    function applySelectedProfileActor() {
      if (state.mode !== 'pc') return;
      const character = selectedCharacter();
      const actor = actorForCharacter(character);
      debugLog('actor.prefill.lookup', {
        character: character?.name || null,
        directActors: character?.actors?.length || 0,
        actor: actor ? {
          id: actor.id,
          name: actor.name,
          character: actor.character,
          token: actor.token,
        } : null,
      });
      if (!actor) {
        els.actorName.value = character?.name || '';
        return;
      }
      applyActorToCreator(actor, character);
    }

    function applyActorToCreator(actor, character = selectedCharacter()) {
      const token = actor.token || {};
      const crop = cropValues(actor);
      const hp = parseHp(actor.bars?.hp || actor.hp || token.hp || '');
      els.actorName.value = actor.name || actor.character || character?.name || '';
      els.actorSize.value = actor.size || token.size || 1;
      els.actorHp.value = hp.max ? (hp.current + '/' + hp.max) : '';
      els.actorAc.value = actor.ac || token.ac || '';
      els.actorBarrier.value = actor.barrier || token.barrier || 0;
      els.actorAction.value = actor.action || '';
      els.actorInfo.value = actor.info || '';
      if (token.placeholder || actor.placeholder) els.placeholder.value = token.placeholder || actor.placeholder;
      if (token.color || actor.color) els.fillColor.value = token.color || actor.color;
      els.cropX.value = crop.x;
      els.cropY.value = crop.y;
      els.cropSize.value = crop.size;
      if (token.rotation ?? actor.rotation) els.rotation.value = token.rotation ?? actor.rotation;
      if (actor.borderStyle || token.borderStyle || token.style) els.borderStyle.value = actor.borderStyle || token.borderStyle || token.style;
      if (actor.borderWidth ?? token.borderWidth ?? token.width) els.borderWidth.value = actor.borderWidth ?? token.borderWidth ?? token.width;
      if (actor.borderPaint || token.borderPaint || token.paint) els.borderPaint.value = actor.borderPaint || token.borderPaint || token.paint;
      if (actor.borderColorA || token.borderColorA || token.colorA) els.borderColor.value = actor.borderColorA || token.borderColorA || token.colorA;
      if (actor.borderColorB || token.borderColorB || token.colorB) els.borderColorB.value = actor.borderColorB || token.borderColorB || token.colorB;
      if (actor.borderDirection || token.borderDirection || token.direction) els.gradientDirection.value = actor.borderDirection || token.borderDirection || token.direction;
      const imageUrl = imageUrlForActor(actor, character);
      debugLog('actor.prefill.apply', {
        id: actor.id,
        name: actor.name,
        character: actor.character,
        imageUrl,
        crop,
        hp,
        token,
      });
      if (imageUrl) {
        els.pcImageSource.value = 'custom';
        els.pcCustomImageUrl.value = imageUrl;
      }
      syncBorderControls();
    }

    function updatePcImage() {
      const isCustom = els.pcImageSource.value === 'custom';
      els.imageSelect.disabled = isCustom;
      els.pcCustomImageFields.classList.toggle('hidden', !isCustom);
      loadImage(isCustom ? els.pcCustomImageUrl.value.trim() : (els.imageSelect.value || ''));
    }

    function loadImage(url) {
      state.image = null;
      state.imageUrl = url || '';
      renderSourcePreview();
      if (!url) {
        debugLog('image.load.skip', { reason: 'empty-url' });
        drawToken();
        return;
      }
      setStatus('Loading image...');
      debugLog('image.load.start', { url, proxied: proxied(url) });
      const image = new Image();
      image.onload = () => {
        state.image = image;
        debugLog('image.load.success', { url, width: image.naturalWidth, height: image.naturalHeight });
        setStatus('');
        renderSourcePreview();
        drawToken();
      };
      image.onerror = () => {
        state.image = null;
        debugWarn('image.load.error', { url, proxied: proxied(url) });
        setStatus('Image could not be loaded.', true);
        drawToken();
      };
      image.src = proxied(url);
    }

    function renderSourcePreview() {
      els.sourcePreview.innerHTML = '';
      if (!state.imageUrl) {
        els.sourcePreview.textContent = 'No source image';
        return;
      }
      const img = document.createElement('img');
      img.alt = 'Source';
      img.src = proxied(state.imageUrl);
      els.sourcePreview.append(img);
    }

    function drawToken() {
      const size = Number(els.outputSize.value);
      const canvas = els.canvas;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, size, size);
      new ActorDisplay({
        placeholder: els.placeholder.value,
        color: els.fillColor.value,
        cropX: Number(els.cropX.value),
        cropY: Number(els.cropY.value),
        cropSize: Number(els.cropSize.value),
        rotation: Number(els.rotation.value),
        flipX: els.flipX.value === 'true',
        flipY: els.flipY.value === 'true',
        shape: els.shape.value,
        borderStyle: els.borderStyle.value,
        borderWidth: Number(els.borderWidth.value),
        borderPaint: els.borderPaint.value,
        borderColorA: els.borderColor.value,
        borderColorB: els.borderColorB.value,
        borderDirection: els.gradientDirection.value,
      }).draw(ctx, {
        centerX: size / 2,
        centerY: size / 2,
        size,
        image: state.image,
        shape: els.shape.value,
      });
    }

    function beginShape(ctx, shape, x, y, width, height) {
      ctx.beginPath();
      if (shape === 'circle') {
        ctx.arc(x + width / 2, y + height / 2, Math.min(width, height) / 2, 0, Math.PI * 2);
      } else {
        ctx.rect(x, y, width, height);
      }
    }

    function calculateCrop(image) {
      const minSide = Math.min(image.naturalWidth, image.naturalHeight);
      const cropSize = Math.max(1, minSide * Number(els.cropSize.value) / 100);
      const maxX = image.naturalWidth - cropSize;
      const maxY = image.naturalHeight - cropSize;
      return {
        x: maxX * Number(els.cropX.value) / 100,
        y: maxY * Number(els.cropY.value) / 100,
        size: cropSize
      };
    }

    function borderStroke(ctx, size) {
      if (els.borderPaint.value !== 'gradient') return els.borderColor.value;
      if (els.gradientDirection.value === 'center-edge') {
        const radial = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        radial.addColorStop(0, els.borderColor.value);
        radial.addColorStop(1, els.borderColorB.value);
        return radial;
      }
      const points = {
        'left-right': [0, 0, size, 0],
        'top-bottom': [0, 0, 0, size],
        'bottom-left-top-right': [0, size, size, 0]
      }[els.gradientDirection.value] || [0, 0, size, 0];
      const gradient = ctx.createLinearGradient(points[0], points[1], points[2], points[3]);
      gradient.addColorStop(0, els.borderColor.value);
      gradient.addColorStop(1, els.borderColorB.value);
      return gradient;
    }

    function downloadPng() {
      drawToken();
      const link = document.createElement('a');
      const base = state.mode === 'pc' ? (els.characterSelect.value || 'pc') : (els.placeholder.value || 'npc');
      link.download = base.toLowerCase().replace(/[^a-z0-9Р°-СЏС‘]+/gi, '-').replace(/^-|-$/g, '') + '-token.png';
      link.href = els.canvas.toDataURL('image/png');
      link.click();
    }

    function yamlValue(value) {
      const text = String(value ?? '');
      if (!text) return '';
      if (text.startsWith('#')) return JSON.stringify(text);
      if (/^[A-Za-z0-9_.#:/?=&,%+ -]+$/.test(text)) return text;
      return JSON.stringify(text);
    }

    function selectedImageOption() {
      return els.imageSelect.options[els.imageSelect.selectedIndex] || null;
    }

    function currentActorName() {
      return els.actorName.value.trim() || (state.mode === 'pc' ? (selectedCharacter()?.name || els.characterSelect.value) : (els.placeholder.value || 'NPC'));
    }

    function borderUnitToPixels(units, size) {
      return Math.max(0, (Number(units) || 0) * size / 100);
    }

    function currentTokenImageUrl() {
      if (state.mode === 'pc') {
        return els.pcImageSource.value === 'custom' ? els.pcCustomImageUrl.value.trim() : (els.imageSelect.value || '');
      }
      return els.npcImageUrl.value.trim();
    }

    function actorIdFromName(name) {
      const slug = String(name || '').trim().toLowerCase().replace(/[^a-z0-9Р°-СЏС‘]+/gi, '-').replace(/^-|-$/g, '');
      return slug || 'actor-' + Date.now();
    }

    function buildTokenYaml() {
      const name = currentActorName();
      const imageUrl = currentTokenImageUrl();
      return stringifyActorBlock({
        id: actorIdFromName(name),
        timestamp: currentTimestamp(),
        type: state.mode === 'pc' ? 'PC' : 'NPC',
        character: state.mode === 'pc' ? (selectedCharacter()?.name || els.characterSelect.value) : null,
        name,
        size: els.actorSize.value || 1,
        ac: els.actorAc.value.trim() || null,
        action: els.actorAction.value.trim() || null,
        info: els.actorInfo.value.trim() || null,
        ribbonVisible: false,
        borderStyle: els.borderStyle.value,
        borderWidth: els.borderWidth.value,
        borderPaint: els.borderPaint.value,
        borderColorA: els.borderPaint.value !== 'none' ? els.borderColor.value : null,
        borderColorB: els.borderPaint.value === 'gradient' ? els.borderColorB.value : null,
        borderDirection: els.borderPaint.value === 'gradient' ? els.gradientDirection.value : null,
        bars: els.actorHp.value.trim() ? { hp: els.actorHp.value.trim() } : {},
        token: {
          source: imageUrl ? 'url' : 'placeholder',
          url: imageUrl || null,
          placeholder: els.placeholder.value,
          color: els.fillColor.value,
          cropX: Number(els.cropX.value),
          cropY: Number(els.cropY.value),
          cropSize: Number(els.cropSize.value),
          rotation: Number(els.rotation.value),
          barrier: Number(els.actorBarrier.value) > 0 ? Number(els.actorBarrier.value) : null,
        },
      });
    }

    async function addYamlToClipboard() {
      const yaml = buildTokenYaml();
      els.yamlOutput.value = yaml;
      els.yamlOutput.classList.remove('hidden');
      try {
        await navigator.clipboard.writeText(yaml);
        setStatus('YAML copied to clipboard.');
      } catch (error) {
        els.yamlOutput.focus();
        els.yamlOutput.select();
        setStatus('YAML is ready below. Clipboard access was not available.', true);
      }
    }

    function loadEnvironmentImage(url) {
      state.environmentImage = null;
      state.environmentImageUrl = url || '';
      if (!url) {
        debugLog('environment.image.skip', { reason: 'empty-url' });
        drawEnvironmentPreview();
        return;
      }
      debugLog('environment.image.start', { url, proxied: proxied(url) });
      const image = new Image();
      image.onload = () => {
        state.environmentImage = image;
        debugLog('environment.image.success', { url, width: image.naturalWidth, height: image.naturalHeight });
        setEnvironmentStatus('');
        drawEnvironmentPreview();
      };
      image.onerror = () => {
        state.environmentImage = null;
        debugWarn('environment.image.error', { url, proxied: proxied(url) });
        setEnvironmentStatus('Background image could not be loaded.', true);
        drawEnvironmentPreview();
      };
      image.src = proxied(url);
    }

    function importEnvironmentImageSize() {
      const url = els.environmentBackgroundUrl.value.trim();
      if (state.environmentImage && state.environmentImageUrl === url) {
        applyEnvironmentCanvasSize(state.environmentImage.naturalWidth, state.environmentImage.naturalHeight);
        return;
      }
      if (!url) {
        setEnvironmentStatus('Background image URL is empty.', true);
        return;
      }
      setEnvironmentStatus('Loading background size...');
      debugLog('environment.size.start', { url, proxied: proxied(url) });
      const image = new Image();
      image.onload = () => {
        state.environmentImage = image;
        state.environmentImageUrl = url;
        debugLog('environment.size.success', { url, width: image.naturalWidth, height: image.naturalHeight });
        applyEnvironmentCanvasSize(image.naturalWidth, image.naturalHeight);
        setEnvironmentStatus('Canvas size imported from image.');
      };
      image.onerror = () => {
        debugWarn('environment.size.error', { url, proxied: proxied(url) });
        setEnvironmentStatus('Background image could not be loaded.', true);
      };
      image.src = proxied(url);
    }

    function applyEnvironmentCanvasSize(width, height) {
      const nextWidth = Math.max(100, Math.round(Number(width) || 1600));
      const nextHeight = Math.max(100, Math.round(Number(height) || 1000));
      state.syncingEnvironmentSize = true;
      els.environmentCanvasWidth.value = nextWidth;
      els.environmentCanvasHeight.value = nextHeight;
      state.syncingEnvironmentSize = false;
      state.environmentAspectRatio = nextWidth / nextHeight;
      state.environmentPreview.cameraTouched = false;
      syncEnvironmentPreviewCamera(true);
      drawEnvironmentPreview();
    }

    function updateEnvironmentAspectRatio() {
      const width = Math.max(100, Number(els.environmentCanvasWidth.value) || 1600);
      const height = Math.max(100, Number(els.environmentCanvasHeight.value) || 1000);
      state.environmentAspectRatio = width / height;
    }

    function setEnvironmentAspectLocked(locked) {
      state.environmentAspectLocked = locked;
      els.environmentAspectLock.setAttribute('aria-pressed', locked ? 'true' : 'false');
      els.environmentAspectLock.querySelector('.lock-open-icon').classList.toggle('hidden', locked);
      els.environmentAspectLock.querySelector('.lock-closed-icon').classList.toggle('hidden', !locked);
      updateEnvironmentAspectRatio();
    }

    function syncEnvironmentAspect(changedField) {
      if (!state.environmentAspectLocked || state.syncingEnvironmentSize) return;
      const ratio = state.environmentAspectRatio || 1;
      state.syncingEnvironmentSize = true;
      if (changedField === 'width') {
        const width = Math.max(100, Number(els.environmentCanvasWidth.value) || 1600);
        els.environmentCanvasHeight.value = Math.max(100, Math.round(width / ratio));
      } else {
        const height = Math.max(100, Number(els.environmentCanvasHeight.value) || 1000);
        els.environmentCanvasWidth.value = Math.max(100, Math.round(height * ratio));
      }
      state.syncingEnvironmentSize = false;
    }

    function viewportScaleBounds(contentWidth, contentHeight) {
      const longSide = Math.max(1, contentWidth, contentHeight);
      return {
        minScale: 250 / longSide,
        maxScale: 1.1,
      };
    }

    function clampViewportTransform(transform, viewportWidth, viewportHeight, contentWidth, contentHeight) {
      const bounds = viewportScaleBounds(contentWidth, contentHeight);
      transform.scale = Math.min(bounds.maxScale, Math.max(bounds.minScale, transform.scale || bounds.minScale));
      const drawnWidth = contentWidth * transform.scale;
      const drawnHeight = contentHeight * transform.scale;
      const marginX = drawnWidth * 0.1;
      const marginY = drawnHeight * 0.1;
      const minOffsetX = viewportWidth - drawnWidth - marginX;
      const maxOffsetX = marginX;
      const minOffsetY = viewportHeight - drawnHeight - marginY;
      const maxOffsetY = marginY;
      transform.offsetX = minOffsetX > maxOffsetX
        ? (viewportWidth - drawnWidth) / 2
        : Math.min(maxOffsetX, Math.max(minOffsetX, transform.offsetX || 0));
      transform.offsetY = minOffsetY > maxOffsetY
        ? (viewportHeight - drawnHeight) / 2
        : Math.min(maxOffsetY, Math.max(minOffsetY, transform.offsetY || 0));
      return transform;
    }

    function fitViewportTransform(transform, viewportWidth, viewportHeight, contentWidth, contentHeight, padding) {
      const bounds = viewportScaleBounds(contentWidth, contentHeight);
      const fitScale = Math.min(viewportWidth / contentWidth, viewportHeight / contentHeight) * padding;
      transform.scale = Math.min(bounds.maxScale, Math.max(bounds.minScale, fitScale));
      transform.offsetX = (viewportWidth - contentWidth * transform.scale) / 2;
      transform.offsetY = (viewportHeight - contentHeight * transform.scale) / 2;
      return clampViewportTransform(transform, viewportWidth, viewportHeight, contentWidth, contentHeight);
    }

    function zoomViewportAt(transform, viewportWidth, viewportHeight, contentWidth, contentHeight, anchorX, anchorY, nextScale) {
      const bounds = viewportScaleBounds(contentWidth, contentHeight);
      const previousScale = transform.scale || bounds.minScale;
      const targetScale = Math.min(bounds.maxScale, Math.max(bounds.minScale, nextScale));
      const sceneX = (anchorX - transform.offsetX) / previousScale;
      const sceneY = (anchorY - transform.offsetY) / previousScale;
      transform.scale = targetScale;
      transform.offsetX = anchorX - sceneX * targetScale;
      transform.offsetY = anchorY - sceneY * targetScale;
      return clampViewportTransform(transform, viewportWidth, viewportHeight, contentWidth, contentHeight);
    }

    function previewViewportSize() {
      const shell = els.environmentCanvas.parentElement;
      return {
        width: Math.max(320, shell?.clientWidth ? shell.clientWidth - 48 : 800),
        height: Math.max(220, shell?.clientHeight ? shell.clientHeight - 48 : 500),
      };
    }

    function syncEnvironmentPreviewCamera(forceFit) {
      const sourceWidth = Math.max(100, Number(els.environmentCanvasWidth.value) || 1600);
      const sourceHeight = Math.max(100, Number(els.environmentCanvasHeight.value) || 1000);
      const viewport = previewViewportSize();
      const camera = state.environmentPreview;
      camera.sourceWidth = sourceWidth;
      camera.sourceHeight = sourceHeight;
      if (forceFit || !camera.cameraTouched) {
        fitViewportTransform(camera.transform, viewport.width, viewport.height, sourceWidth, sourceHeight, 0.96);
      } else {
        clampViewportTransform(camera.transform, viewport.width, viewport.height, sourceWidth, sourceHeight);
      }
    }

    function drawEnvironmentPreview() {
      const sourceWidth = Math.max(100, Number(els.environmentCanvasWidth.value) || 1600);
      const sourceHeight = Math.max(100, Number(els.environmentCanvasHeight.value) || 1000);
      const canvas = els.environmentCanvas;
      const viewport = previewViewportSize();
      syncEnvironmentPreviewCamera(false);
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      canvas.style.width = viewport.width + 'px';
      canvas.style.height = viewport.height + 'px';
      canvas.style.aspectRatio = 'auto';
      const ctx = canvas.getContext('2d');
      const camera = state.environmentPreview.transform;
      ctx.clearRect(0, 0, viewport.width, viewport.height);
      ctx.fillStyle = '#ece7dd';
      ctx.fillRect(0, 0, viewport.width, viewport.height);

      ctx.save();
      ctx.translate(camera.offsetX, camera.offsetY);
      ctx.scale(camera.scale, camera.scale);
      if (state.environmentImage) ctx.drawImage(state.environmentImage, 0, 0, sourceWidth, sourceHeight);
      else {
        ctx.fillStyle = '#ece7dd';
        ctx.fillRect(0, 0, sourceWidth, sourceHeight);
      }

      if (els.environmentGridType.value === 'square') {
        const cell = Math.max(1, Number(els.environmentCell.value) || 70);
        const marginH = Math.max(0, Number(els.environmentMarginH.value) || 0);
        const marginV = Math.max(0, Number(els.environmentMarginV.value) || 0);
        ctx.strokeStyle = 'rgba(36, 33, 28, 0.38)';
        ctx.lineWidth = 1 / camera.scale;
        for (let x = marginH; x <= sourceWidth; x += cell) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, sourceHeight);
          ctx.stroke();
        }
        for (let y = marginV; y <= sourceHeight; y += cell) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(sourceWidth, y);
          ctx.stroke();
        }
      }
      ctx.restore();
      ctx.strokeStyle = '#4a515c';
      ctx.strokeRect(camera.offsetX, camera.offsetY, sourceWidth * camera.scale, sourceHeight * camera.scale);
    }

    function buildEnvironmentYaml() {
      return stringifyEnvironmentBlock(environmentFromForm());
    }

    function currentTimestamp() {
      return new Date().toISOString();
    }

    function nextSceneTokenId(source) {
      const base = actorIdFromName(source?.id || source?.name || source?.character || 'token');
      let candidate = base + '-' + Date.now().toString(36);
      let suffix = 1;
      const used = new Set(state.vtt.tokens.map((token) => String(token.id || '')));
      while (used.has(candidate)) {
        candidate = base + '-' + Date.now().toString(36) + '-' + suffix;
        suffix += 1;
      }
      return candidate;
    }

    function touchToken(token) {
      if (!token) return;
      token.timestamp = currentTimestamp();
      token.dirty = true;
    }

    function currentEnvironmentTimestamp() {
      return state.vtt.environment?.timestamp || currentTimestamp();
    }

    function buildSceneEnvironmentExport(exportTimestamp) {
      const env = state.vtt.environment;
      if (!env) return '';
      return stringifyEnvironmentBlock({
        name: env.name || 'Scene',
        canvas: env.width + 'x' + env.height,
        timestamp: exportTimestamp || env.timestamp || currentTimestamp(),
        scale: env.scale || 1,
        unit: env.unit || (env.grid?.type === 'square' ? 'cell' : '10px'),
        background: { url: env.backgroundUrl || null },
        grid: env.grid || { type: 'free' },
      });
    }

    async function addEnvironmentYamlToClipboard() {
      const yaml = buildEnvironmentYaml();
      els.environmentYamlOutput.value = yaml;
      els.environmentYamlOutput.classList.remove('hidden');
      try {
        await navigator.clipboard.writeText(yaml);
        setEnvironmentStatus('YAML copied to clipboard.');
      } catch (error) {
        els.environmentYamlOutput.focus();
        els.environmentYamlOutput.select();
        setEnvironmentStatus('YAML is ready below. Clipboard access was not available.', true);
      }
    }

    async function openEnvironmentImportModal() {
      els.environmentImportStatus.textContent = '';
      els.environmentImportStatus.classList.remove('error');
      els.environmentImportText.value = '';
      els.environmentImportModal.classList.remove('hidden');
      try {
        const text = await navigator.clipboard.readText();
        if (/\{TT_ENVIRONMENT\}/.test(text)) els.environmentImportText.value = text;
      } catch {}
    }

    function confirmEnvironmentImport() {
      const environment = parseEnvironmentYaml(els.environmentImportText.value);
      if (!environment) {
        els.environmentImportStatus.textContent = 'Environment YAML was not found.';
        els.environmentImportStatus.classList.add('error');
        return;
      }
      applyEnvironmentToForm(environment);
      els.environmentImportModal.classList.add('hidden');
      setEnvironmentStatus('Environment imported.');
    }

    function parseEnvironmentYaml(text) {
      return parseEnvironmentBlock(text);
    }

    function applyEnvironmentToForm(environment) {
      const size = parseCanvasSize(environment.canvas);
      els.environmentName.value = environment.name || 'New Scene';
      els.environmentTimestamp.value = environment.timestamp || currentTimestamp();
      els.environmentCanvasWidth.value = size.width;
      els.environmentCanvasHeight.value = size.height;
      els.environmentScale.value = environment.scale || 1;
      els.environmentUnit.value = environment.unit || (environment.grid?.type === 'square' ? 'cell' : '10px');
      els.environmentBackgroundUrl.value = environment.background?.url || '';
      els.environmentGridType.value = environment.grid?.type || 'free';
      els.environmentCell.value = environment.grid?.cell || 70;
      els.environmentMarginH.value = environment.grid?.marginH || 0;
      els.environmentMarginV.value = environment.grid?.marginV || 0;
      state.environmentPreview.cameraTouched = false;
      updateEnvironmentAspectRatio();
      syncEnvironmentPreviewCamera(true);
      syncEnvironmentControls();
      loadEnvironmentImage(els.environmentBackgroundUrl.value.trim());
    }

    function environmentFromForm() {
      return {
        name: els.environmentName.value.trim() || 'New Scene',
        canvas: (Number(els.environmentCanvasWidth.value) || 1600) + 'x' + (Number(els.environmentCanvasHeight.value) || 1000),
        timestamp: els.environmentTimestamp.value.trim() || currentTimestamp(),
        scale: Number(els.environmentScale.value) || 1,
        unit: els.environmentUnit.value.trim() || (els.environmentGridType.value === 'square' ? 'cell' : '10px'),
        background: { url: els.environmentBackgroundUrl.value.trim() || null },
        grid: {
          type: els.environmentGridType.value,
          cell: Number(els.environmentCell.value) || 70,
          marginH: Number(els.environmentMarginH.value) || 0,
          marginV: Number(els.environmentMarginV.value) || 0,
        },
      };
    }

    function parseCanvasSize(value) {
      return sharedParseCanvasSize(value);
    }

    function openVttScene(environment, actors, options = {}) {
      const size = parseCanvasSize(environment?.canvas);
      state.vtt.environment = {
        name: environment?.name || 'Scene',
        width: size.width,
        height: size.height,
        backgroundUrl: environment?.background?.url || '',
        grid: environment?.grid || { type: 'free' },
        scale: Number(environment?.scale) || 1,
        unit: environment?.unit || (environment?.grid?.type === 'square' ? 'cell' : '10px'),
      };
      state.vtt.cameraTouched = false;
      state.vtt.panning = false;
      state.vtt.panPointerId = null;
      state.vtt.panOrigin = null;
      state.vtt.environmentDirty = Boolean(options.environmentDirty);
      state.vtt.tokens = (actors || []).map(normalizeActorToken);
      state.vtt.profileActors = state.vtt.profileActors || [];
      state.vtt.selectedTokenId = null;
      state.vtt.focusedTokenId = null;
      showView('vttView');
      resizeVttCanvas();
      loadVttSceneImages();
      syncVttRulerControls();
      drawVtt();
    }

    function normalizeActorToken(actor) {
      return normalizeDisplayActor(materializeActorImageUrl(actor));
    }

    function cropValues(actor) {
      const token = actor.token || {};
      const parts = String(token.crop || actor.crop || '').split(',').map((part) => Number(part.trim()));
      return {
        x: finiteNumberOrFallback(token.cropX ?? actor.cropX ?? parts[0], 50),
        y: finiteNumberOrFallback(token.cropY ?? actor.cropY ?? parts[1], 50),
        size: finiteNumberOrFallback(token.cropSize ?? actor.cropSize ?? parts[2], 100),
      };
    }

    function finiteNumberOrNull(value) {
      if (value === null || value === undefined || value === '') return null;
      const number = Number(value);
      return Number.isFinite(number) ? number : null;
    }

    function finiteNumberOrFallback(value, fallback) {
      const number = Number(value);
      return Number.isFinite(number) ? number : fallback;
    }

    function tokenPixelSize(env, token) {
      const size = Math.max(0.5, Number(token.size) || 1);
      return (env.grid?.type === 'square' ? (Number(env.grid.cell) || 70) : unitPx(env)) * size;
    }

    function tokenVisualPixelSize(env, token) {
      const size = Math.max(0.5, Number(token.size) || 1);
      return (env.grid?.type === 'square' ? (Number(env.grid.cell) || 70) : unitPx(env)) * size;
    }

    function parseHp(value) {
      const whole = String(value || '').match(/^\s*(-?\d+)\s*$/);
      if (whole) {
        const amount = Number(whole[1]);
        return { current: amount, max: amount };
      }
      const match = String(value || '').match(/(-?\d+)\s*\/\s*(\d+)/);
      return { current: match ? Number(match[1]) : null, max: match ? Number(match[2]) : null };
    }

    function initials(value) {
      return String(value || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || '?';
    }

    async function loadSceneByIds(ids) {
      if (!ids?.moduleId || !ids?.roomId) return;
      state.currentModuleId = ids.moduleId;
      state.currentRoomId = ids.roomId;
      storeText(STORAGE_KEYS.lastRoomUrl, els.roomUrl.value.trim() || `${window.location.origin}/scene?module=${encodeURIComponent(ids.moduleId)}&room=${encodeURIComponent(ids.roomId)}`);
      els.loadSceneButton.disabled = true;
      debugLog('dm.loadScene.start', { moduleId: ids.moduleId, roomId: ids.roomId });
      try {
        const response = await fetch('/api/module/' + encodeURIComponent(ids.moduleId) + '/room/' + encodeURIComponent(ids.roomId));
        const payload = await response.json();
        if (!response.ok || payload.error) throw new Error(payload.message || payload.error || 'Request failed');
        logParserInfo(payload.parserInfo);
        debugLog('dm.loadScene.result', {
          moduleId: ids.moduleId,
          roomId: ids.roomId,
          blockSummary: summarizeBlocks(payload.blocks),
          sceneActors: payload.scene?.actors?.length || 0,
          profileActors: (payload.blocks || []).filter((block) => block.type === 'actor' && block.source === 'profile').length,
          environment: payload.scene?.environment || null,
        });
        state.vtt.profileActors = (payload.blocks || [])
          .filter((block) => block.type === 'actor' && block.source === 'profile' && block.data)
          .map((block) => block.data);
        openVttScene(payload.scene?.environment || environmentFromForm(), payload.scene?.actors || [], { environmentDirty: false });
      } catch (error) {
        debugWarn('dm.loadScene.error', { moduleId: ids.moduleId, roomId: ids.roomId, message: error.message });
        alert(error.message);
      } finally {
        els.loadSceneButton.disabled = false;
      }
    }

    async function loadSceneFromRoom() {
      const ids = parseRoomUrl(els.roomUrl.value);
      if (!ids) return;
      await loadSceneByIds(ids);
    }

    function parseRoomUrl(value) {
      const moduleMatch = String(value).match(/module=(\d+)/i);
      const roomMatch = String(value).match(/room=(\d+)/i);
      if (!moduleMatch || !roomMatch) {
        alert('Room URL should contain module and room ids.');
        return null;
      }
      return { moduleId: moduleMatch[1], roomId: roomMatch[1] };
    }

    function resizeVttCanvas() {
      const dpr = window.devicePixelRatio || 1;
      els.vttCanvas.width = Math.round(window.innerWidth * dpr);
      els.vttCanvas.height = Math.round(window.innerHeight * dpr);
      els.vttCanvas.style.width = window.innerWidth + 'px';
      els.vttCanvas.style.height = window.innerHeight + 'px';
      const ctx = els.vttCanvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fitVttToScreen(false);
    }

    function fitVttToScreen(forceFit) {
      const env = state.vtt.environment;
      if (!env) return;
      if (forceFit || !state.vtt.cameraTouched) {
        fitViewportTransform(state.vtt.transform, window.innerWidth, window.innerHeight, env.width, env.height, 0.88);
      } else {
        clampViewportTransform(state.vtt.transform, window.innerWidth, window.innerHeight, env.width, env.height);
      }
    }

    function sceneToScreen(point) {
      const t = state.vtt.transform;
      return { x: t.offsetX + point.x * t.scale, y: t.offsetY + point.y * t.scale };
    }

    function screenToScene(point) {
      const t = state.vtt.transform;
      return { x: (point.x - t.offsetX) / t.scale, y: (point.y - t.offsetY) / t.scale };
    }

    function loadVttSceneImages() {
      const env = state.vtt.environment;
      if (env?.backgroundUrl) loadVttImage(env.backgroundUrl);
      for (const token of state.vtt.tokens) if (token.imageUrl) loadVttImage(token.imageUrl);
    }

    function loadVttImage(url) {
      if (!url || state.vtt.images.has(url)) return;
      const image = new Image();
      state.vtt.images.set(url, image);
      debugLog('vtt.image.start', { url, proxied: proxied(url) });
      image.onload = () => {
        debugLog('vtt.image.success', { url, width: image.naturalWidth, height: image.naturalHeight });
        drawVtt();
      };
      image.onerror = () => {
        debugWarn('vtt.image.error', { url, proxied: proxied(url) });
        drawVtt();
      };
      image.src = proxied(url);
    }

    function drawVtt() {
      const env = state.vtt.environment;
      if (!env) return;
      const canvas = els.vttCanvas;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      ctx.fillStyle = '#101216';
      ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

      const topLeft = sceneToScreen({ x: 0, y: 0 });
      const mapWidth = env.width * state.vtt.transform.scale;
      const mapHeight = env.height * state.vtt.transform.scale;
      ctx.save();
      ctx.translate(topLeft.x, topLeft.y);
      ctx.scale(state.vtt.transform.scale, state.vtt.transform.scale);
      ctx.fillStyle = '#e9e4d8';
      ctx.fillRect(0, 0, env.width, env.height);
      const bg = state.vtt.images.get(env.backgroundUrl);
      if (bg?.complete && bg.naturalWidth) ctx.drawImage(bg, 0, 0, env.width, env.height);
      drawVttGrid(ctx, env);
      const orderedTokens = [...state.vtt.tokens]
        .filter((token) => !token.deleted || els.vttShowDeleted.checked)
        .sort((left, right) => tokenPixelSize(env, right) - tokenPixelSize(env, left));
      for (const token of orderedTokens) drawVttToken(ctx, env, token, false);
      for (const token of orderedTokens) drawVttToken(ctx, env, token, true);
      ctx.restore();
      ctx.strokeStyle = '#4a515c';
      ctx.strokeRect(topLeft.x, topLeft.y, mapWidth, mapHeight);
      drawVttRuler(ctx, env);
      renderVttTokenList();
    }

    function drawVttGrid(ctx, env) {
      if (env.grid?.type !== 'square') return;
      const cell = Number(env.grid.cell) || 70;
      const marginH = Number(env.grid.marginH) || 0;
      const marginV = Number(env.grid.marginV) || 0;
      ctx.strokeStyle = 'rgba(10, 12, 15, 0.35)';
      ctx.lineWidth = 1 / state.vtt.transform.scale;
      for (let x = marginH; x <= env.width; x += cell) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, env.height);
        ctx.stroke();
      }
      for (let y = marginV; y <= env.height; y += cell) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(env.width, y);
        ctx.stroke();
      }
      drawGridLabels(ctx, env, cell, marginH, marginV);
    }

    function drawGridLabels(ctx, env, cell, marginH, marginV) {
      ctx.save();
      ctx.font = '700 14px system-ui';
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
      ctx.lineWidth = 3 / state.vtt.transform.scale;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      let col = 0;
      for (let x = marginH + cell / 2; x <= env.width; x += cell) {
        const label = columnLabel(col++);
        ctx.strokeText(label, x, -8);
        ctx.fillText(label, x, -8);
      }
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      let row = 1;
      for (let y = marginV + cell / 2; y <= env.height; y += cell) {
        const label = String(row++);
        ctx.strokeText(label, -8, y);
        ctx.fillText(label, -8, y);
      }
      ctx.restore();
    }

    function columnLabel(index) {
      let value = '';
      let n = index + 1;
      while (n > 0) {
        n -= 1;
        value = String.fromCharCode(65 + (n % 26)) + value;
        n = Math.floor(n / 26);
      }
      return value;
    }

    function gridCoordToPoint(env, coord) {
      if (!coord || env.grid?.type !== 'square') return null;
      const match = String(coord).match(/^([A-Z]+)(\d+)$/i);
      if (!match) return null;
      const cell = Number(env.grid.cell) || 70;
      const marginH = Number(env.grid.marginH) || 0;
      const marginV = Number(env.grid.marginV) || 0;
      const col = match[1].toUpperCase().split('').reduce((sum, char) => sum * 26 + char.charCodeAt(0) - 64, 0) - 1;
      const row = Number(match[2]) - 1;
      return { x: marginH + col * cell + cell / 2, y: marginV + row * cell + cell / 2 };
    }

    function pointToGridCoord(env, point) {
      if (!point || env?.grid?.type !== 'square') return null;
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

    function tokenScenePosition(env, token) {
      if (Number.isFinite(token.x) && Number.isFinite(token.y)) return { x: token.x, y: token.y };
      const coordPoint = gridCoordToPoint(env, token.gridCoord || token.position);
      if (coordPoint) return coordPoint;
      return { x: env.width / 2, y: env.height / 2 };
    }

    function drawVttToken(ctx, env, token, overlaysOnly) {
      const pos = tokenScenePosition(env, token);
      token.x = pos.x;
      token.y = pos.y;
      const size = tokenVisualPixelSize(env, token);
      const r = size / 2;
      const focused = state.vtt.focusedTokenId === token.id || state.vtt.selectedTokenId === token.id;
      const hasHp = token.hpCurrent !== null && token.hpCurrent !== undefined && token.hpMax !== null && token.hpMax !== undefined;
      const dead = hasHp && Number(token.hpCurrent) <= 0;
      if (!overlaysOnly) {
        ctx.save();
        if (token.deleted) ctx.globalAlpha = 0.45;
        const img = state.vtt.images.get(token.imageUrl);
        if (dead) ctx.filter = 'grayscale(1)';
        new ActorDisplay(token).draw(ctx, {
          centerX: pos.x,
          centerY: pos.y,
          size,
          image: img?.complete && img.naturalWidth ? img : null,
          focused,
        });
        ctx.filter = 'none';
        ctx.restore();
        if (dead) drawTokenDeathMark(ctx, pos, r);
        if (token.deleted) drawTokenDeletedMark(ctx, pos, r);
        return;
      }
      if ((els.vttShowNames.checked || focused) && token.name) drawTokenName(ctx, token, pos, r);
      const hpVisible = (els.vttShowHp.checked || focused) && token.hpMax;
      if (hpVisible) drawTokenHp(ctx, token, pos, r, size);
      if ((els.vttShowAc.checked || focused) && token.ac) drawTokenAc(ctx, token, pos, r, size, hpVisible);
      if (focused && token.action && state.vtt.draggingTokenId !== token.id) drawTokenAction(ctx, token, pos, r);
    }

    function drawTokenName(ctx, token, pos, r) {
      if (!token.name) return;
      ctx.font = '600 13px system-ui';
      const width = Math.min(180, Math.max(44, ctx.measureText(token.name).width + 14));
      ctx.fillStyle = 'rgba(8, 10, 13, 0.82)';
      ctx.fillRect(pos.x - width / 2, pos.y - r - 22, width, 18);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(token.name, pos.x, pos.y - r - 13, width - 8);
    }

    function drawTokenBorder(ctx, token, pos, r, size, focused) {
      const width = tokenBorderWidth(token, size);
      const style = token.borderStyle || 'solid';
      const paint = token.borderPaint || 'solid';
      if (style !== 'none' && paint !== 'none' && width > 0) {
        ctx.save();
        ctx.lineWidth = width;
        ctx.strokeStyle = token.deleted ? '#b34242' : tokenBorderStroke(ctx, token, pos, r);
        if (style === 'dashed') ctx.setLineDash([width * 1.4, width * 0.9]);
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, Math.max(1, r - width / 2), 0, Math.PI * 2);
        ctx.stroke();
        if (style === 'dashed') {
          ctx.setLineDash([]);
          ctx.lineWidth = Math.max(1, width * 0.18);
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, Math.max(1, r - ctx.lineWidth / 2), 0, Math.PI * 2);
          ctx.stroke();
        }
        if (style === 'double') {
          ctx.lineWidth = Math.max(1, width * 0.35);
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, Math.max(1, r - width * 1.5), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (focused) {
        ctx.save();
        ctx.lineWidth = Math.max(2, size * 0.07);
        ctx.strokeStyle = '#f7d774';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r + ctx.lineWidth * 0.45, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    function drawTokenDeathMark(ctx, pos, r) {
      const scale = Math.max(0.55, Math.min(1.3, r / 30));
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.lineWidth = 3 * scale;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = '#050506';
      for (const angle of [Math.PI / 4, -Math.PI / 4]) {
        ctx.save();
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(-r * 0.62, 0);
        ctx.lineTo(r * 0.62, 0);
        ctx.stroke();
        for (const x of [-r * 0.62, r * 0.62]) {
          ctx.beginPath();
          ctx.arc(x, 0, 3.3 * scale, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, -r * 0.08, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      for (const x of [-r * 0.12, r * 0.12]) {
        ctx.beginPath();
        ctx.arc(x, -r * 0.12, r * 0.055, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(0, r * 0.02, r * 0.045, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function tokenBorderWidth(token, size) {
      if (token.borderWidth === null || token.borderWidth === undefined || token.borderWidth === '') {
        return Math.max(2, size * 0.07);
      }
      const width = Number(token.borderWidth);
      return Number.isFinite(width) ? borderUnitToPixels(width, size) : Math.max(2, size * 0.07);
    }

    function tokenBorderStroke(ctx, token, pos, r) {
      if (token.borderPaint !== 'gradient') return token.borderColorA || '#20252c';
      if (token.borderDirection === 'center-edge') {
        const radial = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, r);
        radial.addColorStop(0, token.borderColorA || '#20252c');
        radial.addColorStop(1, token.borderColorB || '#f7d774');
        return radial;
      }
      let start = { x: pos.x - r, y: pos.y };
      let end = { x: pos.x + r, y: pos.y };
      if (token.borderDirection === 'top-bottom') {
        start = { x: pos.x, y: pos.y - r };
        end = { x: pos.x, y: pos.y + r };
      } else if (token.borderDirection === 'bottom-left-top-right') {
        start = { x: pos.x - r, y: pos.y + r };
        end = { x: pos.x + r, y: pos.y - r };
      }
      const gradient = ctx.createLinearGradient(start.x, start.y, end.x, end.y);
      gradient.addColorStop(0, token.borderColorA || '#20252c');
      gradient.addColorStop(1, token.borderColorB || '#f7d774');
      return gradient;
    }

    function drawTokenDeletedMark(ctx, pos, r) {
      ctx.save();
      ctx.strokeStyle = 'rgba(179, 66, 66, 0.95)';
      ctx.lineWidth = Math.max(3, r * 0.16);
      ctx.beginPath();
      ctx.moveTo(pos.x - r * 0.62, pos.y - r * 0.62);
      ctx.lineTo(pos.x + r * 0.62, pos.y + r * 0.62);
      ctx.stroke();
      ctx.restore();
    }

    function drawTokenImage(ctx, image, token, centerX, centerY, size) {
      const crop = imageCrop(image, token);
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate((Number(token.rotation) || 0) * Math.PI / 180);
      ctx.drawImage(image, crop.x, crop.y, crop.size, crop.size, -size / 2, -size / 2, size, size);
      ctx.restore();
    }

    function imageCrop(image, token) {
      const minSide = Math.min(image.naturalWidth, image.naturalHeight);
      const cropSize = Math.max(1, minSide * finiteNumberOrFallback(token.cropSize, 100) / 100);
      const maxX = image.naturalWidth - cropSize;
      const maxY = image.naturalHeight - cropSize;
      return {
        x: maxX * finiteNumberOrFallback(token.cropX, 50) / 100,
        y: maxY * finiteNumberOrFallback(token.cropY, 50) / 100,
        size: cropSize,
      };
    }

    function drawTokenHp(ctx, token, pos, r, size) {
      const y = pos.y + r + 5;
      const hpText = (Math.max(0, Number(token.hpCurrent) || 0)) + '/' + (Math.max(1, Number(token.hpMax) || 1)) + (Number(token.barrier) > 0 ? ' +' + token.barrier : '');
      ctx.font = '700 11px system-ui';
      const w = Math.max(size * 1.12, ctx.measureText(hpText).width + 18);
      const hp = Math.max(0, Number(token.hpCurrent) || 0);
      const max = Math.max(1, Number(token.hpMax) || 1);
      const ratio = hp / max;
      ctx.fillStyle = 'rgba(8, 10, 13, 0.85)';
      ctx.fillRect(pos.x - w / 2, y, w, 16);
      ctx.fillStyle = ratio > 1 ? '#1b7f86' : ratio === 1 ? '#36b365' : ratio > 0.3 ? '#d7a72f' : ratio > 0 ? '#c7433b' : '#1a1a1a';
      ctx.fillRect(pos.x - w / 2, y, w * Math.min(1, ratio), 16);
      if (Number(token.barrier) > 0) {
        ctx.fillStyle = 'rgba(86, 58, 138, 0.82)';
        ctx.fillRect(pos.x - w / 2, y, w * Math.min(1, Number(token.barrier) / max), 4);
      }
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(hpText, pos.x, y + 8);
    }

    function drawTokenAc(ctx, token, pos, r, size, hpVisible) {
      const x = pos.x;
      const y = pos.y + r + (hpVisible ? 28 : 7);
      ctx.fillStyle = '#1f6fcb';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 12, y + 5);
      ctx.lineTo(x + 9, y + 20);
      ctx.lineTo(x, y + 26);
      ctx.lineTo(x - 9, y + 20);
      ctx.lineTo(x - 12, y + 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '800 12px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(token.ac), x, y + 13);
    }

    function wrapCanvasText(ctx, text, maxWidth) {
      const sourceLines = String(text || '').replace(/\r\n/g, '\n').split('\n');
      const wrapped = [];
      for (const sourceLine of sourceLines) {
        const line = sourceLine || '';
        if (!line) {
          wrapped.push('');
          continue;
        }
        let current = '';
        for (const word of line.split(/\s+/)) {
          if (!word) continue;
          const candidate = current ? current + ' ' + word : word;
          if (!current || ctx.measureText(candidate).width <= maxWidth) {
            current = candidate;
            continue;
          }
          wrapped.push(current);
          current = word;
          while (ctx.measureText(current).width > maxWidth && current.length > 1) {
            let slice = current.length - 1;
            while (slice > 1 && ctx.measureText(current.slice(0, slice)).width > maxWidth) slice -= 1;
            wrapped.push(current.slice(0, slice));
            current = current.slice(slice);
          }
        }
        wrapped.push(current);
      }
      return wrapped.length ? wrapped : [''];
    }

    function drawTokenAction(ctx, token, pos, r) {
      const text = String(token.action || '').trim();
      if (!text) return;
      ctx.font = '13px system-ui';
      const maxContentWidth = 520 - 18;
      const lines = wrapCanvasText(ctx, text, maxContentWidth);
      const contentWidth = lines.reduce((max, line) => Math.max(max, ctx.measureText(line).width), 0);
      const width = Math.min(520, Math.max(90, Math.ceil(contentWidth) + 18));
      const lineHeight = 16;
      const height = 18 + lines.length * lineHeight;
      const x = pos.x + r * 1.05;
      const y = pos.y - r - 66;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.fillRect(x, y, width, height);
      ctx.strokeRect(x, y, width, height);
      ctx.fillStyle = '#1b1f24';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      lines.forEach((line, index) => {
        ctx.fillText(line, x + 9, y + 9 + index * lineHeight);
      });
    }

    function drawVttRuler(ctx, env) {
      const ruler = state.vtt.ruler;
      if (!ruler) {
        els.vttRulerReadout.classList.add('hidden');
        return;
      }
      const start = sceneToScreen(ruler.start);
      const end = sceneToScreen(ruler.end);
      const color = rulerColor();
      ctx.save();
      ctx.strokeStyle = color.stroke;
      ctx.fillStyle = color.fill;
      ctx.lineWidth = 3;
      const type = els.vttRulerType.value;
      if (type === 'circle') {
        const radius = Math.hypot(end.x - start.x, end.y - start.y);
        ctx.beginPath();
        ctx.arc(start.x, start.y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (type === 'cone') {
        const angle = Number(els.vttConeAngle.value) * Math.PI / 180;
        const direction = Math.atan2(end.y - start.y, end.x - start.x);
        const radius = Math.hypot(end.x - start.x, end.y - start.y);
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.arc(start.x, start.y, radius, direction - angle / 2, direction + angle / 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (type === 'cube') {
        ctx.fillRect(Math.min(start.x, end.x), Math.min(start.y, end.y), Math.abs(end.x - start.x), Math.abs(end.y - start.y));
        ctx.strokeRect(Math.min(start.x, end.x), Math.min(start.y, end.y), Math.abs(end.x - start.x), Math.abs(end.y - start.y));
      } else if (type === 'line') {
        ctx.lineWidth = Math.max(3, (Number(els.vttLineWidth.value) || 1) * unitPx(env) * state.vtt.transform.scale * 1.5);
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
      }
      ctx.lineWidth = 3;
      if (type === 'manhattan') {
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
      }
      drawCoveredPoints(ctx, env, ruler, type);
      ctx.restore();
      if (type === 'cube') drawCubeSideLabels(ctx, env, ruler);
      const value = measureRuler(env, ruler, type);
      els.vttRulerReadout.textContent = value.toFixed(1) + ' ' + env.unit;
      els.vttRulerReadout.style.left = end.x + 'px';
      els.vttRulerReadout.style.top = end.y + 'px';
      els.vttRulerReadout.classList.remove('hidden');
    }

    function rulerColor() {
      const hex = els.vttRulerColor.value || '#f7d774';
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return {
        stroke: `rgba(${r}, ${g}, ${b}, 1)`,
        fill: `rgba(${r}, ${g}, ${b}, 0.2)`,
        point: `rgba(${r}, ${g}, ${b}, 0.8)`,
      };
    }

    function drawCubeSideLabels(ctx, env, ruler) {
      const start = sceneToScreen(ruler.start);
      const end = sceneToScreen(ruler.end);
      const unit = unitPx(env);
      const width = Math.abs(ruler.end.x - ruler.start.x) / unit * env.scale;
      const height = Math.abs(ruler.end.y - ruler.start.y) / unit * env.scale;
      drawMeasureLabel(ctx, (start.x + end.x) / 2, Math.min(start.y, end.y) - 10, width.toFixed(1) + ' ' + env.unit);
      drawMeasureLabel(ctx, Math.max(start.x, end.x) + 10, (start.y + end.y) / 2, height.toFixed(1) + ' ' + env.unit);
    }

    function drawMeasureLabel(ctx, x, y, text) {
      ctx.save();
      ctx.font = '700 12px system-ui';
      const width = ctx.measureText(text).width + 12;
      ctx.fillStyle = 'rgba(8, 10, 13, 0.86)';
      ctx.fillRect(x - width / 2, y - 12, width, 20);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x, y - 2);
      ctx.restore();
    }

    function unitPx(env) {
      return env.grid?.type === 'square' ? Number(env.grid.cell) || 70 : 10;
    }

    function measureRuler(env, ruler, type) {
      const unit = unitPx(env);
      if (type === 'manhattan') return (Math.abs(ruler.end.x - ruler.start.x) + Math.abs(ruler.end.y - ruler.start.y)) / unit * env.scale;
      return Math.hypot(ruler.end.x - ruler.start.x, ruler.end.y - ruler.start.y) / unit * env.scale;
    }

    function drawCoveredPoints(ctx, env, ruler, type) {
      if (env.grid?.type !== 'square' || !['cone', 'circle', 'cube', 'line'].includes(type)) return;
      if (type === 'line' && Math.hypot(ruler.end.x - ruler.start.x, ruler.end.y - ruler.start.y) < 0.001) return;
      const cell = Number(env.grid.cell) || 70;
      const points = [];
      for (let x = Number(env.grid.marginH) || 0; x <= env.width; x += cell) {
        for (let y = Number(env.grid.marginV) || 0; y <= env.height; y += cell) {
          points.push({ x, y }, { x: x + cell / 2, y: y + cell / 2 });
        }
      }
      const angle = Number(els.vttConeAngle.value) * Math.PI / 180;
      const direction = Math.atan2(ruler.end.y - ruler.start.y, ruler.end.x - ruler.start.x);
      const radius = Math.hypot(ruler.end.x - ruler.start.x, ruler.end.y - ruler.start.y);
      for (const point of points) {
        if (point.x < 0 || point.y < 0 || point.x > env.width || point.y > env.height) continue;
        const dx = point.x - ruler.start.x;
        const dy = point.y - ruler.start.y;
        const dist = Math.hypot(dx, dy);
        let inside = false;
        if (type === 'circle') inside = dist <= radius;
        if (type === 'cone') inside = dist <= radius && Math.abs(angleDelta(Math.atan2(dy, dx), direction)) <= angle / 2;
        if (type === 'cube') inside = point.x >= Math.min(ruler.start.x, ruler.end.x) && point.x <= Math.max(ruler.start.x, ruler.end.x) && point.y >= Math.min(ruler.start.y, ruler.end.y) && point.y <= Math.max(ruler.start.y, ruler.end.y);
        if (type === 'line') {
          const segment = distanceToSegment(point, ruler.start, ruler.end);
          inside = segment.t >= 0 && segment.t <= 1 && segment.distance <= (Number(els.vttLineWidth.value) || 1) * unitPx(env) / 2;
        }
        if (inside) {
          const screen = sceneToScreen(point);
          ctx.fillStyle = rulerColor().point;
          ctx.beginPath();
          ctx.arc(screen.x, screen.y, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function angleDelta(a, b) {
      return Math.atan2(Math.sin(a - b), Math.cos(a - b));
    }

    function distanceToSegment(point, a, b) {
      const length2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1;
      const rawT = ((point.x - a.x) * (b.x - a.x) + (point.y - a.y) * (b.y - a.y)) / length2;
      const t = Math.max(0, Math.min(1, rawT));
      return {
        distance: Math.hypot(point.x - (a.x + t * (b.x - a.x)), point.y - (a.y + t * (b.y - a.y))),
        t: rawT,
      };
    }

    function gridLockActive(event) {
      if (state.vtt.environment?.grid?.type !== 'square') return false;
      const locked = state.vtt.gridLock;
      return event?.shiftKey ? !locked : locked;
    }

    function snapScenePoint(point, event) {
      const env = state.vtt.environment;
      if (!gridLockActive(event)) return point;
      const cell = Number(env.grid.cell) || 70;
      const marginH = Number(env.grid.marginH) || 0;
      const marginV = Number(env.grid.marginV) || 0;
      const snap = (value, margin) => {
        const local = value - margin;
        const node = Math.round(local / cell) * cell + margin;
        const center = Math.round((local - cell / 2) / cell) * cell + cell / 2 + margin;
        return Math.abs(value - node) < Math.abs(value - center) ? node : center;
      };
      return { x: snap(point.x, marginH), y: snap(point.y, marginV) };
    }

    function tokenAt(point) {
      const env = state.vtt.environment;
      if (!env) return null;
      const hitOrder = state.vtt.tokens
        .map((token, index) => ({ token, index }))
        .filter(({ token }) => !token.deleted || els.vttShowDeleted.checked)
        .sort((left, right) => {
          const sizeDelta = tokenPixelSize(env, left.token) - tokenPixelSize(env, right.token);
          return sizeDelta || right.index - left.index;
        });
      for (const { token } of hitOrder) {
        const pos = tokenScenePosition(env, token);
        const size = tokenPixelSize(env, token);
        if (Math.hypot(point.x - pos.x, point.y - pos.y) <= size / 2) return token;
      }
      return null;
    }

    function vttPointerPoint(event) {
      const rect = els.vttCanvas.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    }

    function handleVttPointerDown(event) {
      if (event.button === 1 || event.button === 2) {
        state.vtt.panning = true;
        state.vtt.panPointerId = event.pointerId;
        state.vtt.panOrigin = {
          clientX: event.clientX,
          clientY: event.clientY,
          offsetX: state.vtt.transform.offsetX,
          offsetY: state.vtt.transform.offsetY,
        };
        els.vttCanvas.setPointerCapture(event.pointerId);
        event.preventDefault();
        return;
      }
      if (event.button && event.button !== 0) return;
      const point = screenToScene(vttPointerPoint(event));
      if (state.vtt.tool === 'ruler') {
        if (state.vtt.ruler) {
          state.vtt.ruler = null;
          drawVtt();
          return;
        }
        const snapped = snapScenePoint(point, event);
        state.vtt.ruler = { start: snapped, end: snapped };
        els.vttCanvas.setPointerCapture(event.pointerId);
        drawVtt();
        return;
      }
      const token = tokenAt(point);
      state.vtt.focusedTokenId = token?.id || null;
      state.vtt.selectedTokenId = token?.id || null;
      if (token) {
        state.vtt.draggingTokenId = token.id;
        state.vtt.dragOffset = { x: token.x - point.x, y: token.y - point.y };
        els.vttCanvas.setPointerCapture(event.pointerId);
      }
      drawVtt();
    }

    function handleVttPointerMove(event) {
      if (state.vtt.panning && state.vtt.panPointerId === event.pointerId) {
        state.vtt.transform.offsetX = state.vtt.panOrigin.offsetX + (event.clientX - state.vtt.panOrigin.clientX);
        state.vtt.transform.offsetY = state.vtt.panOrigin.offsetY + (event.clientY - state.vtt.panOrigin.clientY);
        state.vtt.cameraTouched = true;
        clampViewportTransform(state.vtt.transform, window.innerWidth, window.innerHeight, state.vtt.environment.width, state.vtt.environment.height);
        drawVtt();
        return;
      }
      const point = screenToScene(vttPointerPoint(event));
      if (state.vtt.ruler && state.vtt.tool === 'ruler') {
        state.vtt.ruler.end = snapScenePoint(point, event);
        drawVtt();
        return;
      }
      if (state.vtt.draggingTokenId) {
        const token = state.vtt.tokens.find((item) => item.id === state.vtt.draggingTokenId);
        if (token) {
          const next = snapScenePoint({ x: point.x + state.vtt.dragOffset.x, y: point.y + state.vtt.dragOffset.y }, event);
          token.x = next.x;
          token.y = next.y;
          token.action = token.action;
          drawVtt();
        }
      }
    }

    function handleVttPointerUp(event) {
      if (state.vtt.panning && state.vtt.panPointerId === event.pointerId) {
        state.vtt.panning = false;
        state.vtt.panPointerId = null;
        state.vtt.panOrigin = null;
        drawVtt();
        return;
      }
      if (state.vtt.ruler && state.vtt.tool === 'ruler') {
        state.vtt.ruler.end = snapScenePoint(screenToScene(vttPointerPoint(event)), event);
      }
      if (state.vtt.draggingTokenId) {
        const token = state.vtt.tokens.find((item) => item.id === state.vtt.draggingTokenId);
        if (token) touchToken(token);
      }
      state.vtt.draggingTokenId = null;
      renderVttTokenList();
      drawVtt();
    }

    function handleVttContextMenu(event) {
      event.preventDefault();
    }

    function handleVttDoubleClick(event) {
      const token = tokenAt(screenToScene(vttPointerPoint(event)));
      if (token) openTokenSettings(token.id);
    }

    function handleVttWheel(event) {
      const env = state.vtt.environment;
      if (!env) return;
      event.preventDefault();
      const point = vttPointerPoint(event);
      const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12;
      zoomViewportAt(state.vtt.transform, window.innerWidth, window.innerHeight, env.width, env.height, point.x, point.y, state.vtt.transform.scale * factor);
      state.vtt.cameraTouched = true;
      drawVtt();
    }

    function previewPointerPoint(event) {
      const rect = els.environmentCanvas.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    }

    function handleEnvironmentPreviewPointerDown(event) {
      if (event.button !== 1 && event.button !== 2) return;
      state.environmentPreview.panning = true;
      state.environmentPreview.panPointerId = event.pointerId;
      state.environmentPreview.panOrigin = {
        clientX: event.clientX,
        clientY: event.clientY,
        offsetX: state.environmentPreview.transform.offsetX,
        offsetY: state.environmentPreview.transform.offsetY,
      };
      els.environmentCanvas.setPointerCapture(event.pointerId);
      event.preventDefault();
    }

    function handleEnvironmentPreviewPointerMove(event) {
      if (!state.environmentPreview.panning || state.environmentPreview.panPointerId !== event.pointerId) return;
      state.environmentPreview.transform.offsetX = state.environmentPreview.panOrigin.offsetX + (event.clientX - state.environmentPreview.panOrigin.clientX);
      state.environmentPreview.transform.offsetY = state.environmentPreview.panOrigin.offsetY + (event.clientY - state.environmentPreview.panOrigin.clientY);
      state.environmentPreview.cameraTouched = true;
      const viewport = previewViewportSize();
      clampViewportTransform(
        state.environmentPreview.transform,
        viewport.width,
        viewport.height,
        state.environmentPreview.sourceWidth,
        state.environmentPreview.sourceHeight
      );
      drawEnvironmentPreview();
    }

    function handleEnvironmentPreviewPointerUp(event) {
      if (!state.environmentPreview.panning || state.environmentPreview.panPointerId !== event.pointerId) return;
      state.environmentPreview.panning = false;
      state.environmentPreview.panPointerId = null;
      state.environmentPreview.panOrigin = null;
      drawEnvironmentPreview();
    }

    function handleEnvironmentPreviewWheel(event) {
      const viewport = previewViewportSize();
      const point = previewPointerPoint(event);
      event.preventDefault();
      const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12;
      zoomViewportAt(
        state.environmentPreview.transform,
        viewport.width,
        viewport.height,
        state.environmentPreview.sourceWidth,
        state.environmentPreview.sourceHeight,
        point.x,
        point.y,
        state.environmentPreview.transform.scale * factor
      );
      state.environmentPreview.cameraTouched = true;
      drawEnvironmentPreview();
    }

    function handleEnvironmentPreviewContextMenu(event) {
      event.preventDefault();
    }

    function openTokenSettings(tokenId) {
      const token = state.vtt.tokens.find((item) => item.id === tokenId);
      if (!token) return;
      state.vtt.selectedTokenId = token.id;
      els.settingsName.value = token.name || '';
      els.settingsTimestamp.value = token.timestamp || state.vtt.environment?.timestamp || currentTimestamp();
      els.settingsSize.value = token.size || 1;
      els.settingsAc.value = token.ac || '';
      els.settingsHpCurrent.value = token.hpCurrent ?? '';
      els.settingsHpMax.value = token.hpMax ?? '';
      els.settingsBarrier.value = token.barrier || 0;
      els.settingsAction.value = token.action || '';
      els.settingsInfo.value = token.info || '';
      els.settingsRibbon.value = token.ribbon || '#000000';
      els.settingsRibbonVisible.checked = token.ribbonVisible !== false;
      els.settingsShape.value = token.shape || 'circle';
      els.settingsBorderStyle.value = token.borderStyle || 'solid';
      els.settingsBorderWidth.value = token.borderWidth ?? 7;
      els.settingsBorderPaint.value = token.borderPaint || 'solid';
      els.settingsBorderColorA.value = token.borderColorA || '#20252c';
      els.settingsBorderColorB.value = token.borderColorB || '#f7d774';
      els.settingsBorderDirection.value = token.borderDirection || 'left-right';
      syncSettingsBorderControls();
      els.settingsDeleted.checked = Boolean(token.deleted);
      els.deleteTokenSettings.textContent = token.deleted ? 'Restore Token' : 'Delete Token';
      els.tokenSettingsModal.classList.remove('hidden');
      drawVtt();
    }

    function saveTokenSettings() {
      const token = state.vtt.tokens.find((item) => item.id === state.vtt.selectedTokenId);
      if (!token) return;
      token.name = els.settingsName.value.trim();
      token.timestamp = els.settingsTimestamp.value.trim();
      token.size = Math.max(0.5, Number(els.settingsSize.value) || 1);
      token.ac = els.settingsAc.value.trim();
      token.hpCurrent = els.settingsHpCurrent.value === '' ? null : Number(els.settingsHpCurrent.value);
      token.hpMax = els.settingsHpMax.value === '' ? null : Number(els.settingsHpMax.value);
      token.barrier = Number(els.settingsBarrier.value) || 0;
      token.action = els.settingsAction.value.trim();
      token.info = els.settingsInfo.value.trim();
      token.ribbon = els.settingsRibbon.value;
      token.ribbonVisible = els.settingsRibbonVisible.checked;
      token.shape = els.settingsShape.value;
      token.borderStyle = els.settingsBorderStyle.value;
      token.borderWidth = Math.max(0, Number(els.settingsBorderWidth.value) || 0);
      token.borderPaint = els.settingsBorderPaint.value;
      token.borderColorA = els.settingsBorderColorA.value;
      token.borderColorB = els.settingsBorderColorB.value;
      token.borderDirection = els.settingsBorderDirection.value;
      token.deleted = els.settingsDeleted.checked;
      touchToken(token);
      els.tokenSettingsModal.classList.add('hidden');
      renderVttTokenList();
      drawVtt();
    }

    function toggleSelectedTokenDeleted() {
      const token = state.vtt.tokens.find((item) => item.id === state.vtt.selectedTokenId);
      if (!token) return;
      token.deleted = !token.deleted;
      touchToken(token);
      els.tokenSettingsModal.classList.add('hidden');
      renderVttTokenList();
      drawVtt();
    }

    function syncVttRulerControls() {
      const type = els.vttRulerType.value;
      const gridMode = state.vtt.environment?.grid?.type === 'square';
      els.vttGridLock.classList.toggle('hidden', !gridMode);
      els.vttConeAngle.classList.toggle('hidden', type !== 'cone');
      els.vttLineWidth.classList.toggle('hidden', type !== 'line');
      const manhattan = [...els.vttRulerType.options].find((option) => option.value === 'manhattan');
      if (manhattan) manhattan.disabled = !gridMode;
      if (!gridMode && type === 'manhattan') els.vttRulerType.value = 'direct';
    }

    function loadVttPreferences() {
      try {
        const stored = JSON.parse(localStorage.getItem('ttrpg-vtt-preferences') || '{}');
        if (stored.rulerColor) els.vttRulerColor.value = stored.rulerColor;
        els.vttShowNames.checked = Boolean(stored.showNames);
        els.vttShowHp.checked = Boolean(stored.showHp);
        els.vttShowAc.checked = Boolean(stored.showAc);
        els.vttShowDeleted.checked = Boolean(stored.showDeleted);
      } catch {}
    }

    function saveVttPreferences() {
      localStorage.setItem('ttrpg-vtt-preferences', JSON.stringify({
        rulerColor: els.vttRulerColor.value,
        showNames: els.vttShowNames.checked,
        showHp: els.vttShowHp.checked,
        showAc: els.vttShowAc.checked,
        showDeleted: els.vttShowDeleted.checked,
      }));
    }

    function setVttRulerEnabled(enabled) {
      state.vtt.tool = enabled ? 'ruler' : 'select';
      els.vttRulerTool.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      if (!enabled) state.vtt.ruler = null;
      syncVttRulerControls();
      drawVtt();
    }

    async function importTokenFromClipboard() {
      try {
        const text = await navigator.clipboard.readText();
        const token = parseActorYaml(text);
        if (!token) throw new Error('Clipboard does not contain a TT_ACTOR block.');
        addTokenToScene(token);
      } catch (error) {
        els.importTokenText.value = '';
        els.importTokenStatus.textContent = '';
        els.importTokenModal.classList.remove('hidden');
      }
    }

    function confirmImportToken() {
      const token = parseActorYaml(els.importTokenText.value);
      if (!token) {
        els.importTokenStatus.textContent = 'No valid TT_ACTOR block found.';
        els.importTokenStatus.classList.add('error');
        return;
      }
      addTokenToScene(token);
      els.importTokenModal.classList.add('hidden');
    }

    function availableProfileActors() {
      const sceneIds = new Set(state.vtt.tokens.map((token) => String(token.id)));
      return (state.vtt.profileActors || []).filter((actor) => {
        const id = String(actor.id || actor.name || actor.character || '');
        return id && !sceneIds.has(id);
      });
    }

    async function refreshVttProfileActors() {
      const moduleId = state.currentModuleId;
      if (!moduleId) return;
      debugLog('dm.refreshProfileActors.start', { moduleId });
      const response = await fetch('/api/module/' + encodeURIComponent(moduleId) + '/profiles');
      const payload = await response.json();
      if (!response.ok || payload.error) throw new Error(payload.message || payload.error || 'Request failed');
      debugLog('dm.refreshProfileActors.result', {
        moduleId,
        characters: payload.characters?.length || 0,
        summary: summarizeCharacters(payload.characters || []),
      });
      state.profiles = payload.characters || [];
      state.profilesLoaded = true;
      logParserInfo(payload.parserInfo);
      const profileActors = (payload.characters || []).flatMap((character) =>
        (character.actors || []).map((actor) => materializeActorImageUrl({ character: character.name, ...actor }))
      );
      const merged = new Map();
      for (const actor of [...(state.vtt.profileActors || []), ...profileActors]) {
        const key = String(actor.id || actor.name || actor.character || Math.random());
        merged.set(key, actor);
      }
      state.vtt.profileActors = [...merged.values()];
      debugLog('dm.refreshProfileActors.merged', {
        moduleId,
        importedActors: profileActors.length,
        totalProfileActors: state.vtt.profileActors.length,
      });
    }

    async function openImportPcModal() {
      if (!state.currentModuleId) {
        const provided = window.prompt('Module URL or module id for character profiles:', '');
        const moduleId = extractModuleId(provided || '');
        if (!moduleId) return;
        state.currentModuleId = moduleId;
      }
      els.importPcSelect.innerHTML = '';
      els.importPcStatus.textContent = 'Loading profile PCs...';
      els.importPcStatus.classList.remove('error');
      els.confirmImportPc.disabled = true;
      els.importPcModal.classList.remove('hidden');
      try {
        await refreshVttProfileActors();
      } catch (error) {
        debugWarn('dm.refreshProfileActors.error', { message: error.message });
        els.importPcStatus.textContent = error.message;
        els.importPcStatus.classList.add('error');
        return;
      }
      const actors = availableProfileActors();
      els.importPcSelect.innerHTML = '';
      els.importPcStatus.classList.remove('error');
      if (!actors.length) {
        els.importPcStatus.textContent = (state.vtt.profileActors || []).length ? 'All profile PCs are already on the scene.' : 'No profile PCs found. Load a room or check character profiles.';
        els.confirmImportPc.disabled = true;
      } else {
        for (const actor of actors) {
          const option = document.createElement('option');
          option.value = actor.id || actor.name || actor.character;
          option.textContent = actor.name || actor.character || actor.id;
          els.importPcSelect.append(option);
        }
        els.importPcStatus.textContent = '';
        els.confirmImportPc.disabled = false;
      }
      els.importPcModal.classList.remove('hidden');
    }

    function confirmImportPc() {
      const actor = availableProfileActors().find((item) => String(item.id || item.name || item.character) === els.importPcSelect.value);
      if (!actor) {
        els.importPcStatus.textContent = 'No PC selected.';
        els.importPcStatus.classList.add('error');
        return;
      }
      const token = normalizeActorToken(actor);
      touchToken(token);
      addTokenToScene(token);
      els.importPcModal.classList.add('hidden');
    }

    function parseActorYaml(text) {
      const actor = parseActorBlock(text);
      return actor ? normalizeActorToken(actor) : null;
    }

    function parseSceneYaml(text) {
      const blocks = parseTabletopBlocks(text || '');
      if (!blocks.length) return null;
      const scene = buildScene(blocks);
      if (!scene.environment) return null;
      return scene;
    }

    async function openSceneFromQuery() {
      const url = new URL(window.location.href);
      const moduleId = url.searchParams.get('module');
      const roomId = url.searchParams.get('room');
      try {
        const zippedScene = readSceneZipFromUrl(url);
        if (zippedScene) {
          const scene = parseSceneYaml(zippedScene);
          if (!scene) {
            debugWarn('scene.query.invalid_zip', { length: zippedScene.length });
            return false;
          }
          state.currentModuleId = moduleId || null;
          state.currentRoomId = roomId || null;
          state.vtt.profileActors = [];
          openVttScene(scene.environment, scene.actors || [], { environmentDirty: false });
          debugLog('scene.query.opened.zip', {
            actors: scene.actors?.length || 0,
            environment: scene.environment?.name || null,
          });
          return true;
        }
      } catch (error) {
        debugWarn('scene.query.decode_zip_failed', { message: error.message });
        return false;
      }
      if (!moduleId || !roomId) return false;
      els.roomUrl.value = `${window.location.origin}/scene?module=${encodeURIComponent(moduleId)}&room=${encodeURIComponent(roomId)}`;
      await loadSceneByIds({ moduleId, roomId });
      debugLog('scene.query.opened', { moduleId, roomId });
      return true;
    }

    function parseLooseYaml(raw) {
      const data = {};
      let section = null;
      for (const source of String(raw || '').split('\n')) {
        const line = source.trim();
        if (!line || line.startsWith('#')) continue;
        const match = line.match(/^([^:]+):(.*)$/);
        if (!match) continue;
        const key = match[1].trim();
        const value = match[2].trim();
        if (['bars', 'token', 'background', 'grid'].includes(key)) {
          data[key] = {};
          section = key;
          continue;
        }
        if (section && !['id', 'type', 'name', 'character', 'position', 'grid_coord', 'x', 'y', 'size', 'rotation', 'timestamp', 'ac', 'action', 'info', 'ribbon', 'ribbonVisible', 'borderStyle', 'borderWidth', 'borderPaint', 'borderColorA', 'borderColorB', 'borderDirection', 'deleted', 'canvas', 'scale', 'unit'].includes(key)) {
          data[section][key] = yamlScalar(value);
        } else {
          data[key] = yamlScalar(value);
          section = null;
        }
      }
      return data;
    }

    function yamlScalar(value) {
      if (value === '') return null;
      if (value.startsWith('"') && value.endsWith('"')) {
        try {
          return JSON.parse(value);
        } catch {}
        return value.slice(1, -1).replace(/\\n/g, '\n');
      }
      if (value.startsWith("'") && value.endsWith("'")) return value.slice(1, -1);
      if (/^-?\d+(?:\.\d+)?$/.test(value)) return Number(value);
      if (value === 'true') return true;
      if (value === 'false') return false;
      return value;
    }

    function addTokenToScene(token) {
      const env = state.vtt.environment;
      const center = screenToScene({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
      token.x = Math.max(0, Math.min(env.width, center.x));
      token.y = Math.max(0, Math.min(env.height, center.y));
      token.id = nextSceneTokenId(token);
      token.dirty = true;
      state.vtt.tokens.push(token);
      if (token.imageUrl) loadVttImage(token.imageUrl);
      state.vtt.selectedTokenId = token.id;
      touchToken(token);
      renderVttTokenList();
      drawVtt();
    }

    function openSceneTokenModal() {
      els.sceneTokenModal.classList.remove('hidden');
      syncSceneTokenBorderControls();
      drawSceneTokenPreview();
    }

    function drawSceneTokenPreview() {
      const canvas = els.sceneTokenPreview;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, 256, 256);
      new ActorDisplay({
        placeholder: els.sceneTokenPlaceholder.value,
        color: els.sceneTokenColor.value,
        shape: els.sceneTokenShape.value,
        cropX: Number(els.sceneTokenCropX.value),
        cropY: Number(els.sceneTokenCropY.value),
        cropSize: Number(els.sceneTokenCropSize.value),
        rotation: Number(els.sceneTokenRotation.value),
        ...sceneTokenBorderFromForm(),
      }).draw(ctx, {
        centerX: 128,
        centerY: 128,
        size: 224,
        image: state.vtt.tokenDraftImage?.complete && state.vtt.tokenDraftImage.naturalWidth ? state.vtt.tokenDraftImage : null,
      });
    }

    function sceneTokenBorderFromForm() {
      return {
        borderStyle: els.sceneTokenBorderStyle.value,
        borderWidth: Number(els.sceneTokenBorderWidth.value) || 0,
        borderPaint: els.sceneTokenBorderPaint.value,
        borderColorA: els.sceneTokenBorderColorA.value,
        borderColorB: els.sceneTokenBorderColorB.value,
        borderDirection: els.sceneTokenBorderDirection.value,
      };
    }

    function loadSceneTokenImage() {
      const url = els.sceneTokenImageUrl.value.trim();
      state.vtt.tokenDraftImageUrl = url;
      if (!url) {
        state.vtt.tokenDraftImage = null;
        debugLog('sceneToken.image.skip', { reason: 'empty-url' });
        drawSceneTokenPreview();
        return;
      }
      try {
        new URL(url);
      } catch {
        state.vtt.tokenDraftImage = null;
        debugLog('sceneToken.image.skip', { reason: 'invalid-url', url });
        drawSceneTokenPreview();
        return;
      }
      const image = new Image();
      debugLog('sceneToken.image.start', { url, proxied: proxied(url) });
      image.onload = () => {
        if (state.vtt.tokenDraftImageUrl !== url) return;
        state.vtt.tokenDraftImage = image;
        debugLog('sceneToken.image.success', { url, width: image.naturalWidth, height: image.naturalHeight });
        drawSceneTokenPreview();
      };
      image.onerror = () => {
        if (state.vtt.tokenDraftImageUrl !== url) return;
        state.vtt.tokenDraftImage = null;
        debugWarn('sceneToken.image.error', { url, proxied: proxied(url) });
        drawSceneTokenPreview();
      };
      image.src = proxied(url);
    }

    function scheduleSceneTokenImageLoad() {
      clearTimeout(state.vtt.tokenDraftImageTimer);
      state.vtt.tokenDraftImageTimer = window.setTimeout(loadSceneTokenImage, 450);
    }

    function addSceneTokenFromModal() {
      const hp = parseHp(els.sceneTokenHp.value);
      const imageUrl = els.sceneTokenImageUrl.value.trim();
      addTokenToScene({
        id: 'token-' + Date.now(),
        name: els.sceneTokenName.value.trim() || 'Token',
        timestamp: state.vtt.environment?.timestamp || currentTimestamp(),
        imageUrl,
        placeholder: els.sceneTokenPlaceholder.value.trim() || initials(els.sceneTokenName.value),
        color: els.sceneTokenColor.value,
        cropX: Number(els.sceneTokenCropX.value) || 50,
        cropY: Number(els.sceneTokenCropY.value) || 50,
        cropSize: Number(els.sceneTokenCropSize.value) || 100,
        rotation: Number(els.sceneTokenRotation.value) || 0,
        shape: els.sceneTokenShape.value,
        size: Math.max(0.5, Number(els.sceneTokenSize.value) || 1),
        hpCurrent: hp.current,
        hpMax: hp.max,
        barrier: 0,
        ac: els.sceneTokenAc.value.trim(),
        action: els.sceneTokenAction.value.trim(),
        info: els.sceneTokenInfo.value.trim(),
        ribbon: '',
        ribbonVisible: false,
        token: {
          source: imageUrl ? 'url' : 'placeholder',
          url: imageUrl || null,
        },
        ...sceneTokenBorderFromForm(),
        deleted: false,
      });
      els.sceneTokenModal.classList.add('hidden');
    }

    function currentSceneActorSnapshot(token, exportTimestamp) {
      if (!token) return null;
      return {
        id: token.id,
        type: token.type || null,
        character: token.character || null,
        name: token.name || '',
        timestamp: exportTimestamp || token.timestamp || state.vtt.environment?.timestamp || currentTimestamp(),
        x: token.x,
        y: token.y,
        grid_coord: token.gridCoord || token.position || null,
        size: token.size,
        deleted: Boolean(token.deleted),
        ac: token.ac || null,
        action: token.action || null,
        info: token.info || null,
        bars: token.hpMax ? { hp: `${token.hpCurrent ?? 0}/${token.hpMax}` } : {},
        token: {
          source: token.imageUrl ? 'url' : 'placeholder',
          url: token.imageUrl || null,
          placeholder: token.placeholder,
          color: token.color,
          shape: token.shape,
          cropX: token.cropX,
          cropY: token.cropY,
          cropSize: token.cropSize,
          rotation: token.rotation,
          barrier: token.barrier || null,
          ribbon: token.ribbon || null,
          ribbonVisible: token.ribbonVisible !== false,
          borderStyle: token.borderStyle,
          borderWidth: token.borderWidth,
          borderPaint: token.borderPaint,
          borderColorA: token.borderColorA,
          borderColorB: token.borderColorB,
          borderDirection: token.borderDirection,
        },
      };
    }

    function actorToYaml(token, exportTimestamp) {
      return stringifyActorBlock(currentSceneActorSnapshot(token, exportTimestamp), {
        environment: state.vtt.environment,
        position: state.vtt.environment ? tokenScenePosition(state.vtt.environment, token) : { x: token.x ?? 0, y: token.y ?? 0 },
      });
    }

    function selectedVttToken() {
      return state.vtt.tokens.find((item) => item.id === state.vtt.selectedTokenId) || null;
    }

    async function copySelectedTokenToClipboard() {
      const token = selectedVttToken();
      if (!token) return false;
      const yaml = actorToYaml(token);
      try {
        await navigator.clipboard.writeText(yaml);
      } catch {
        return false;
      }
      return true;
    }

    async function pasteTokenFromClipboard() {
      try {
        const text = await navigator.clipboard.readText();
        const token = parseActorYaml(text);
        if (!token) return false;
        addTokenToScene(token);
        return true;
      } catch {
        return false;
      }
    }

    function isEditableElement(element) {
      return Boolean(element && (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA' || element.tagName === 'SELECT' || element.isContentEditable));
    }

    async function copyTokenSettingsToClipboard() {
      const success = await copySelectedTokenToClipboard();
      if (!success) return;
      els.tokenSettingsModal.classList.add('hidden');
    }

    function focusCameraOnToken(token) {
      const env = state.vtt.environment;
      if (!env || !token) return;
      const pos = tokenScenePosition(env, token);
      state.vtt.transform.offsetX = window.innerWidth / 2 - pos.x * state.vtt.transform.scale;
      state.vtt.transform.offsetY = window.innerHeight / 2 - pos.y * state.vtt.transform.scale;
      state.vtt.cameraTouched = true;
      clampViewportTransform(state.vtt.transform, window.innerWidth, window.innerHeight, env.width, env.height);
      state.vtt.selectedTokenId = token.id;
      state.vtt.focusedTokenId = token.id;
      drawVtt();
    }

    function renderVttTokenList() {
      if (!els.vttTokenListBody) return;
      els.vttTokenListBody.innerHTML = '';
      const tokens = [...state.vtt.tokens].filter((token) => !token.deleted || els.vttShowDeleted.checked);
      for (const token of tokens) {
        const row = document.createElement('tr');
        row.dataset.tokenId = token.id;
        row.addEventListener('click', () => focusCameraOnToken(token));
        row.addEventListener('dblclick', () => openTokenSettings(token.id));

        const tokenCell = document.createElement('td');
        const chip = document.createElement('span');
        chip.className = 'vtt-token-chip';
        const canvas = document.createElement('canvas');
        canvas.width = 28;
        canvas.height = 28;
        chip.append(canvas);
        tokenCell.append(chip);
        row.append(tokenCell);

        const nameCell = document.createElement('td');
        nameCell.textContent = token.name || '';
        row.append(nameCell);

        const hpCell = document.createElement('td');
        hpCell.textContent = token.hpMax != null ? `${token.hpCurrent ?? 0}/${token.hpMax}` : '';
        row.append(hpCell);

        const acCell = document.createElement('td');
        acCell.textContent = token.ac || '';
        row.append(acCell);

        els.vttTokenListBody.append(row);

        const ctx = canvas.getContext('2d');
        new ActorDisplay(token).draw(ctx, {
          centerX: 14,
          centerY: 14,
          size: 26,
          image: (() => {
            const img = state.vtt.images.get(token.imageUrl);
            return img?.complete && img.naturalWidth ? img : null;
          })(),
          focused: state.vtt.selectedTokenId === token.id,
        });
      }
    }

    function exportActorsForMode() {
      return els.vttExportFull.checked ? state.vtt.tokens : state.vtt.tokens.filter((token) => token.dirty);
    }

    function shouldExportEnvironment() {
      return els.vttExportFull.checked || state.vtt.environmentDirty || !hasRoomSceneSource();
    }

    function hasRoomSceneSource() {
      return Boolean(state.currentModuleId && state.currentRoomId);
    }

    function buildVttYaml(exportMode, exportTimestamp = currentTimestamp()) {
      const parts = [];
      const fullExport = exportMode === 'full';
      const actors = fullExport ? state.vtt.tokens : exportActorsForMode();
      if (fullExport || shouldExportEnvironment()) parts.push(buildSceneEnvironmentExport(exportTimestamp));
      const actorsYaml = actors.map((token) => actorToYaml(token, exportTimestamp)).join('\n\n');
      if (actorsYaml) parts.push(actorsYaml);
      return parts.filter(Boolean).join('\n\n');
    }

    function buildSceneShareUrl() {
      const url = new URL('/scene', window.location.origin);
      if (state.currentModuleId) url.searchParams.set('module', state.currentModuleId);
      if (state.currentRoomId) url.searchParams.set('room', state.currentRoomId);
      return url.toString();
    }

    function buildSceneZipShareUrl() {
      const url = new URL(buildSceneZipUrl(window.location.origin, buildVttYaml('full')));
      if (state.currentModuleId) url.searchParams.set('module', state.currentModuleId);
      if (state.currentRoomId) url.searchParams.set('room', state.currentRoomId);
      return url.toString();
    }

    function buildVttExportYaml() {
      if (els.vttExportZipLink.checked) {
        const link = buildSceneZipShareUrl();
        return `Сцена: [link]${link}[/link]`;
      }
      const exportMode = els.vttExportFull.checked ? 'full' : 'diff';
      const bodyYaml = buildVttYaml(exportMode);
      if (!bodyYaml) return '';
      const link = buildSceneShareUrl();
      return `Сцена: [link]${link}[/link]\n[spoiler]${bodyYaml}[/spoiler]`;
    }

    function updateVttExportModal() {
      els.vttExportText.value = buildVttExportYaml();
      const hasSceneData = state.vtt.tokens.length || state.vtt.environment;
      if (els.vttExportZipLink.checked) {
        const warning = hasSceneData ? zipLinkWarning(els.vttExportText.value.match(/\[link](.*?)\[\/link]/)?.[1] || '') : '';
        els.vttExportStatus.textContent = warning;
        els.vttExportStatus.classList.toggle('error', Boolean(warning));
        return;
      }
      els.vttExportStatus.textContent = (exportActorsForMode().length || shouldExportEnvironment()) ? '' : 'No changed scene data.';
      els.vttExportStatus.classList.toggle('error', false);
    }

    function openVttExportModal() {
      els.vttExportDiff.checked = true;
      updateVttExportModal();
      els.vttExportModal.classList.remove('hidden');
    }

    async function copyVttExportYaml() {
      const yaml = buildVttExportYaml();
      if (!yaml) {
        els.vttExportStatus.textContent = 'No YAML to copy.';
        els.vttExportStatus.classList.add('error');
        return;
      }
      try {
        await navigator.clipboard.writeText(yaml);
      } catch {
        els.vttExportText.focus();
        els.vttExportText.select();
        els.vttExportStatus.textContent = 'YAML is ready below. Clipboard access was not available.';
        els.vttExportStatus.classList.add('error');
        return;
      }
      els.vttExportModal.classList.add('hidden');
      els.vttExportChangedActors.classList.add('copied');
      window.setTimeout(() => els.vttExportChangedActors.classList.remove('copied'), 1000);
      drawVtt();
    }
    function syncEnvironmentControls() {
      els.environmentGridFields.classList.toggle('hidden', els.environmentGridType.value !== 'square');
      if (els.environmentGridType.value === 'square' && els.environmentUnit.value === '10px') els.environmentUnit.value = 'cell';
      if (els.environmentGridType.value === 'free' && els.environmentUnit.value === 'cell') els.environmentUnit.value = '10px';
      if (!state.environmentAspectLocked) updateEnvironmentAspectRatio();
      syncEnvironmentPreviewCamera(false);
      drawEnvironmentPreview();
    }

    function syncBorderControls() {
      const isNone = els.borderPaint.value === 'none';
      const isGradient = els.borderPaint.value === 'gradient';
      els.borderColor.disabled = isNone;
      els.borderColorB.disabled = !isGradient;
      els.gradientDirection.disabled = !isGradient;
    }

    function syncSceneTokenBorderControls() {
      syncTokenBorderInputs(
        els.sceneTokenBorderStyle,
        els.sceneTokenBorderWidth,
        els.sceneTokenBorderPaint,
        els.sceneTokenBorderColorA,
        els.sceneTokenBorderColorB,
        els.sceneTokenBorderDirection
      );
    }

    function syncSettingsBorderControls() {
      syncTokenBorderInputs(
        els.settingsBorderStyle,
        els.settingsBorderWidth,
        els.settingsBorderPaint,
        els.settingsBorderColorA,
        els.settingsBorderColorB,
        els.settingsBorderDirection
      );
    }

    function syncTokenBorderInputs(styleInput, widthInput, paintInput, colorAInput, colorBInput, directionInput) {
      const noBorder = styleInput.value === 'none' || paintInput.value === 'none' || Number(widthInput.value) <= 0;
      const gradient = paintInput.value === 'gradient' && !noBorder;
      widthInput.disabled = styleInput.value === 'none';
      paintInput.disabled = styleInput.value === 'none';
      colorAInput.disabled = noBorder;
      colorBInput.disabled = !gradient;
      directionInput.disabled = !gradient;
    }

    for (const button of els.viewButtons) {
      button.addEventListener('click', () => showView(button.dataset.view));
    }
    els.environmentYamlButton.addEventListener('click', addEnvironmentYamlToClipboard);
    els.environmentImportButton.addEventListener('click', openEnvironmentImportModal);
    els.cancelEnvironmentImport.addEventListener('click', () => els.environmentImportModal.classList.add('hidden'));
    els.confirmEnvironmentImport.addEventListener('click', confirmEnvironmentImport);
    els.environmentOpenVttButton.addEventListener('click', () => {
      state.currentModuleId = null;
      state.currentRoomId = null;
      openVttScene(environmentFromForm(), [], { environmentDirty: true });
    });
    els.environmentImportSize.addEventListener('click', importEnvironmentImageSize);
    els.environmentAspectLock.addEventListener('click', () => setEnvironmentAspectLocked(!state.environmentAspectLocked));
    els.environmentBackgroundUrl.addEventListener('change', () => loadEnvironmentImage(els.environmentBackgroundUrl.value.trim()));
    els.environmentCanvasWidth.addEventListener('input', () => syncEnvironmentAspect('width'));
    els.environmentCanvasHeight.addEventListener('input', () => syncEnvironmentAspect('height'));
    for (const control of [els.environmentName, els.environmentCanvasWidth, els.environmentCanvasHeight, els.environmentGridType, els.environmentCell, els.environmentMarginH, els.environmentMarginV, els.environmentTimestamp, els.environmentScale, els.environmentUnit]) {
      control.addEventListener('input', syncEnvironmentControls);
      control.addEventListener('change', syncEnvironmentControls);
    }
    window.addEventListener('resize', () => {
      drawEnvironmentPreview();
      resizeVttCanvas();
      drawVtt();
    });
    els.environmentCanvas.addEventListener('pointerdown', handleEnvironmentPreviewPointerDown);
    els.environmentCanvas.addEventListener('pointermove', handleEnvironmentPreviewPointerMove);
    els.environmentCanvas.addEventListener('pointerup', handleEnvironmentPreviewPointerUp);
    els.environmentCanvas.addEventListener('pointercancel', handleEnvironmentPreviewPointerUp);
    els.environmentCanvas.addEventListener('wheel', handleEnvironmentPreviewWheel, { passive: false });
    els.environmentCanvas.addEventListener('contextmenu', handleEnvironmentPreviewContextMenu);

    els.loadSceneButton.addEventListener('click', loadSceneFromRoom);
    els.vttBackToMenu.addEventListener('click', () => showView('menuView'));
    els.vttImportToken.addEventListener('click', importTokenFromClipboard);
    els.vttImportPc.addEventListener('click', openImportPcModal);
    els.vttCreateToken.addEventListener('click', openSceneTokenModal);
    els.vttRulerTool.addEventListener('click', () => setVttRulerEnabled(state.vtt.tool !== 'ruler'));
    els.vttGridLock.addEventListener('click', () => {
      state.vtt.gridLock = !state.vtt.gridLock;
      els.vttGridLock.setAttribute('aria-pressed', state.vtt.gridLock ? 'true' : 'false');
    });
    els.vttExportChangedActors.addEventListener('click', openVttExportModal);
    els.cancelVttExport.addEventListener('click', () => els.vttExportModal.classList.add('hidden'));
    els.copyVttExport.addEventListener('click', copyVttExportYaml);
    for (const control of [els.vttExportDiff, els.vttExportFull, els.vttExportZipLink]) {
      control.addEventListener('input', updateVttExportModal);
      control.addEventListener('change', updateVttExportModal);
    }
    const storedVttControls = [els.vttRulerColor, els.vttShowNames, els.vttShowHp, els.vttShowAc, els.vttShowDeleted];
    for (const control of [els.vttRulerType, els.vttConeAngle, els.vttLineWidth, ...storedVttControls]) {
      control.addEventListener('input', () => {
        if (control === els.vttRulerType && state.vtt.tool !== 'ruler') setVttRulerEnabled(true);
        if (storedVttControls.includes(control)) saveVttPreferences();
        syncVttRulerControls();
        drawVtt();
      });
      control.addEventListener('change', () => {
        if (control === els.vttRulerType && state.vtt.tool !== 'ruler') setVttRulerEnabled(true);
        if (storedVttControls.includes(control)) saveVttPreferences();
        syncVttRulerControls();
        drawVtt();
      });
    }
    els.vttCanvas.addEventListener('pointerdown', handleVttPointerDown);
    els.vttCanvas.addEventListener('pointermove', handleVttPointerMove);
    els.vttCanvas.addEventListener('pointerup', handleVttPointerUp);
    els.vttCanvas.addEventListener('pointercancel', handleVttPointerUp);
    els.vttCanvas.addEventListener('wheel', handleVttWheel, { passive: false });
    els.vttCanvas.addEventListener('contextmenu', handleVttContextMenu);
    els.vttCanvas.addEventListener('dblclick', handleVttDoubleClick);
    els.cancelImportToken.addEventListener('click', () => els.importTokenModal.classList.add('hidden'));
    els.confirmImportToken.addEventListener('click', confirmImportToken);
    els.cancelImportPc.addEventListener('click', () => els.importPcModal.classList.add('hidden'));
    els.confirmImportPc.addEventListener('click', confirmImportPc);
    els.cancelSceneToken.addEventListener('click', () => els.sceneTokenModal.classList.add('hidden'));
    els.addSceneToken.addEventListener('click', addSceneTokenFromModal);
    els.sceneTokenImageUrl.addEventListener('input', scheduleSceneTokenImageLoad);
    const sceneTokenPreviewControls = [els.sceneTokenName, els.sceneTokenPlaceholder, els.sceneTokenCropX, els.sceneTokenCropY, els.sceneTokenCropSize, els.sceneTokenRotation, els.sceneTokenColor, els.sceneTokenShape, els.sceneTokenBorderStyle, els.sceneTokenBorderWidth, els.sceneTokenBorderPaint, els.sceneTokenBorderColorA, els.sceneTokenBorderColorB, els.sceneTokenBorderDirection];
    for (const control of sceneTokenPreviewControls) {
      control.addEventListener('input', () => {
        syncSceneTokenBorderControls();
        drawSceneTokenPreview();
      });
      control.addEventListener('change', () => {
        syncSceneTokenBorderControls();
        drawSceneTokenPreview();
      });
    }
    for (const control of [els.settingsBorderStyle, els.settingsBorderWidth, els.settingsBorderPaint, els.settingsBorderColorA, els.settingsBorderColorB, els.settingsBorderDirection]) {
      control.addEventListener('input', syncSettingsBorderControls);
      control.addEventListener('change', syncSettingsBorderControls);
    }
    els.cancelTokenSettings.addEventListener('click', () => els.tokenSettingsModal.classList.add('hidden'));
    els.copyTokenSettings.addEventListener('click', copyTokenSettingsToClipboard);
    els.deleteTokenSettings.addEventListener('click', toggleSelectedTokenDeleted);
    els.saveTokenSettings.addEventListener('click', saveTokenSettings);
    for (const backdrop of [els.importTokenModal, els.importPcModal, els.sceneTokenModal, els.tokenSettingsModal, els.environmentImportModal, els.vttExportModal]) {
      backdrop.addEventListener('pointerdown', (event) => {
        if (event.target === backdrop) backdrop.classList.add('hidden');
      });
    }
    window.addEventListener('keydown', (event) => {
      if (state.vtt.environment && !isEditableElement(document.activeElement) && (event.ctrlKey || event.metaKey)) {
        if (event.key.toLowerCase() === 'c') {
          if (state.vtt.selectedTokenId) {
            event.preventDefault();
            copySelectedTokenToClipboard();
          }
          return;
        }
        if (event.key.toLowerCase() === 'v') {
          event.preventDefault();
          pasteTokenFromClipboard();
          return;
        }
      }
      if (event.key === 'Escape') {
        if (state.vtt.ruler) {
          state.vtt.ruler = null;
          drawVtt();
          return;
        }
        for (const backdrop of [els.importTokenModal, els.importPcModal, els.sceneTokenModal, els.tokenSettingsModal, els.environmentImportModal, els.vttExportModal]) backdrop.classList.add('hidden');
      }
    });

    els.pcTab.addEventListener('click', () => setMode('pc'));
    els.npcTab.addEventListener('click', () => setMode('npc'));
    els.loadProfiles.addEventListener('click', loadProfiles);
    els.characterSelect.addEventListener('change', fillImages);
    els.imageSelect.addEventListener('change', updatePcImage);
    els.pcImageSource.addEventListener('change', updatePcImage);
    els.loadPcCustomImage.addEventListener('click', updatePcImage);
    els.pcCustomImageUrl.addEventListener('change', updatePcImage);
    els.loadNpcImage.addEventListener('click', () => loadImage(els.npcImageUrl.value.trim()));
    els.npcImageUrl.addEventListener('change', () => loadImage(els.npcImageUrl.value.trim()));
    els.download.addEventListener('click', downloadPng);
    els.yamlButton.addEventListener('click', addYamlToClipboard);
    for (const control of [els.placeholder, els.outputSize, els.cropX, els.cropY, els.cropSize, els.rotation, els.flipX, els.flipY, els.shape, els.borderStyle, els.borderWidth, els.borderPaint, els.gradientDirection, els.borderColor, els.borderColorB, els.fillColor]) {
      control.addEventListener('input', drawToken);
      control.addEventListener('change', () => {
        syncBorderControls();
        drawToken();
      });
    }

    syncBorderControls();
    syncSceneTokenBorderControls();
    syncSettingsBorderControls();
    loadVttPreferences();
    els.roomUrl.value = loadStoredText(STORAGE_KEYS.lastRoomUrl);
    els.gameUrl.value = loadStoredText(STORAGE_KEYS.lastModuleUrl);
    els.environmentTimestamp.value = currentTimestamp();
    setEnvironmentAspectLocked(false);
    syncEnvironmentControls();
    drawToken();
    openSceneFromQuery();
