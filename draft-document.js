(function attachDraftDocumentNative(global) {
  'use strict';

  // Evidence: DraftCodec.kt / DraftImageRenderer.kt / DrawingBoardView.kt in APK 6.4.904.
  const DRAW_MODE = Object.freeze({ pen: 0, eraser: 1, highlighter: 2 });
  const WIDTH_DP = Object.freeze({
    small: Object.freeze({ pen: 0.6, highlighter: 5, eraser: 8 }),
    middle: Object.freeze({ pen: 1.2, highlighter: 8, eraser: 16 }),
    large: Object.freeze({ pen: 2, highlighter: 12, eraser: 30 }),
  });
  const HIGHLIGHTER_ALPHA = 128 / 255;
  const MAX_RENDER_EDGE = 2048;

  function emptyDocument() {
    return { schemaVersion: 2, portrait: null, landscape: null };
  }

  function isOrientation(value) {
    return value === 'portrait' || value === 'landscape';
  }

  function drawModeForTool(tool) {
    return DRAW_MODE[tool] ?? DRAW_MODE.pen;
  }

  function toolForDrawMode(drawMode) {
    if (drawMode === DRAW_MODE.eraser) return 'eraser';
    if (drawMode === DRAW_MODE.highlighter) return 'highlighter';
    return 'pen';
  }

  function sizeForWidth(width, tool) {
    const widths = WIDTH_DP.middle;
    const reference = widths[tool] ?? widths.pen;
    if (!Number.isFinite(width) || width <= 0) return 'middle';
    if (width < reference * 1.25) return 'small';
    if (width > reference * 1.75) return 'large';
    return 'middle';
  }

  function widthForStroke(stroke) {
    if (Number.isFinite(stroke?.width) && stroke.width > 0) return stroke.width;
    const tool = stroke?.tool || 'pen';
    return WIDTH_DP[stroke?.size]?.[tool] ?? WIDTH_DP.middle[tool] ?? WIDTH_DP.middle.pen;
  }

  function colorToNative(color) {
    const value = String(color || '#333333').replace('#', '');
    const rgb = value.length === 3
      ? value.split('').map((part) => part + part).join('')
      : value.slice(-6).padStart(6, '0');
    return (0xff000000 | Number.parseInt(rgb, 16)) | 0;
  }

  function colorToCss(value) {
    const unsigned = Number(value) >>> 0;
    return `#${(unsigned & 0x00ffffff).toString(16).padStart(6, '0')}`;
  }

  function newPathId() {
    if (global.crypto?.randomUUID) return global.crypto.randomUUID();
    return `path-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function ensureStrokeIdentity(stroke) {
    if (!stroke.id) stroke.id = newPathId();
    if (!stroke.createdAt) stroke.createdAt = Date.now();
    if (stroke.copiedFrom == null) delete stroke.copiedFrom;
    return stroke;
  }

  function layerFromStrokes(strokes, canvasWidth, canvasHeight) {
    const width = Math.max(1, Math.round(Number(canvasWidth) || 1));
    const height = Math.max(1, Math.round(Number(canvasHeight) || 1));
    const paths = (Array.isArray(strokes) ? strokes : []).flatMap((stroke) => {
      const points = Array.isArray(stroke?.points) ? stroke.points : [];
      if (!points.length) return [];
      ensureStrokeIdentity(stroke);
      const tool = stroke.tool || 'pen';
      return [{
        id: stroke.id,
        ...(stroke.copiedFrom ? { copiedFrom: stroke.copiedFrom } : {}),
        createdAt: Number(stroke.createdAt) || Date.now(),
        drawMode: drawModeForTool(tool),
        color: colorToNative(stroke.color),
        width: widthForStroke(stroke),
        points: points.flatMap((point) => [
          Math.round((Number(point.x) || 0) * width * 100) / 100,
          Math.round((Number(point.y) || 0) * height * 100) / 100,
        ]),
      }];
    });
    return { canvasWidth: width, canvasHeight: height, paths };
  }

  function layerToStrokes(layer, fallbackWidth, fallbackHeight) {
    if (!layer || !Array.isArray(layer.paths)) return [];
    const width = Math.max(1, Number(layer.canvasWidth) || Number(fallbackWidth) || 1);
    const height = Math.max(1, Number(layer.canvasHeight) || Number(fallbackHeight) || 1);
    return layer.paths.flatMap((path) => {
      if (!path || !Array.isArray(path.points) || path.points.length < 2) return [];
      const tool = toolForDrawMode(Number(path.drawMode));
      const strokeWidth = Number(path.width) || WIDTH_DP.middle[tool];
      const points = [];
      for (let index = 0; index + 1 < path.points.length; index += 2) {
        points.push({
          x: (Number(path.points[index]) || 0) / width,
          y: (Number(path.points[index + 1]) || 0) / height,
        });
      }
      return [{
        id: path.id || newPathId(),
        copiedFrom: path.copiedFrom || undefined,
        createdAt: Number(path.createdAt) || Date.now(),
        tool,
        size: sizeForWidth(strokeWidth, tool),
        width: strokeWidth,
        color: colorToCss(path.color),
        points,
      }];
    });
  }

  function normalizeLayer(layer) {
    if (!layer || !Array.isArray(layer.paths)) return null;
    return {
      canvasWidth: Math.max(0, Math.round(Number(layer.canvasWidth) || 0)),
      canvasHeight: Math.max(0, Math.round(Number(layer.canvasHeight) || 0)),
      paths: layer.paths.filter((path) => path && Array.isArray(path.points)).map((path) => ({
        id: typeof path.id === 'string' ? path.id : newPathId(),
        ...(typeof path.copiedFrom === 'string' && path.copiedFrom ? { copiedFrom: path.copiedFrom } : {}),
        createdAt: Number(path.createdAt) || Date.now(),
        drawMode: Number(path.drawMode) || 0,
        color: Number(path.color) || colorToNative('#333333'),
        width: Number(path.width) || WIDTH_DP.middle.pen,
        points: path.points.flatMap((value) => [Number(value) || 0]),
      })),
    };
  }

  function parse(json) {
    try {
      const raw = typeof json === 'string' ? JSON.parse(json) : json;
      if (Array.isArray(raw)) {
        return { schemaVersion: 0, portrait: { canvasWidth: 0, canvasHeight: 0, paths: raw }, landscape: null };
      }
      if (!raw || typeof raw !== 'object') return emptyDocument();
      return {
        schemaVersion: Number(raw.schemaVersion) || 2,
        portrait: normalizeLayer(raw.portrait),
        landscape: normalizeLayer(raw.landscape),
      };
    } catch {
      return emptyDocument();
    }
  }

  function serialize(document) {
    return JSON.stringify({
      schemaVersion: 2,
      ...(document?.portrait ? { portrait: document.portrait } : {}),
      ...(document?.landscape ? { landscape: document.landscape } : {}),
    });
  }

  function isEmpty(document) {
    return !document?.portrait?.paths?.length && !document?.landscape?.paths?.length;
  }

  function layerExtent(layer) {
    let maxX = 0;
    let maxY = 0;
    for (const path of layer?.paths || []) {
      for (let index = 0; index + 1 < path.points.length; index += 2) {
        maxX = Math.max(maxX, Number(path.points[index]) || 0);
        maxY = Math.max(maxY, Number(path.points[index + 1]) || 0);
      }
    }
    return { width: Math.ceil(maxX + 16), height: Math.ceil(maxY + 16) };
  }

  function tracePath(context, path, scale = 1) {
    const points = path?.points || [];
    if (points.length < 2) return false;
    let previousX = Number(points[0]) || 0;
    let previousY = Number(points[1]) || 0;
    context.beginPath();
    context.moveTo(previousX * scale, previousY * scale);
    for (let index = 2; index + 1 < points.length; index += 2) {
      const controlX = Number(points[index]) || 0;
      const controlY = Number(points[index + 1]) || 0;
      const middleX = (controlX + previousX) / 2;
      const middleY = (controlY + previousY) / 2;
      context.quadraticCurveTo(previousX * scale, previousY * scale, middleX * scale, middleY * scale);
      previousX = controlX;
      previousY = controlY;
    }
    context.lineTo(previousX * scale, previousY * scale);
    return true;
  }

  function paintForPath(path) {
    const drawMode = Number(path.drawMode) || DRAW_MODE.pen;
    return {
      composite: drawMode === DRAW_MODE.eraser ? 'destination-out' : 'source-over',
      alpha: drawMode === DRAW_MODE.highlighter ? HIGHLIGHTER_ALPHA : 1,
      cap: drawMode === DRAW_MODE.highlighter ? 'square' : 'round',
      join: drawMode === DRAW_MODE.highlighter ? 'bevel' : 'round',
    };
  }

  function drawPath(context, path, scale = 1) {
    if (!tracePath(context, path, scale)) return;
    const paint = paintForPath(path);
    context.save();
    context.globalCompositeOperation = paint.composite;
    context.globalAlpha = paint.alpha;
    context.strokeStyle = colorToCss(path.color);
    context.lineWidth = (Number(path.width) || WIDTH_DP.middle.pen) * scale;
    context.lineCap = paint.cap;
    context.lineJoin = paint.join;
    context.stroke();
    context.restore();
  }

  function renderLayer(layer) {
    const extent = layerExtent(layer);
    const width = Math.max(1, Number(layer?.canvasWidth) || extent.width || 1);
    const height = Math.max(1, Number(layer?.canvasHeight) || extent.height || 1);
    const scale = Math.min(1, MAX_RENDER_EDGE / Math.max(width, height));
    const canvas = global.document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext('2d');
    for (const path of layer?.paths || []) drawPath(context, path, scale);
    return canvas;
  }

  async function renderPng(document) {
    const layers = [];
    for (const orientation of ['portrait', 'landscape']) {
      const layer = document?.[orientation];
      if (!layer?.paths?.length) continue;
      const canvas = renderLayer(layer);
      if (canvas.width > 0 && canvas.height > 0) layers.push(canvas);
    }
    if (!layers.length) throw new Error('draft document has no drawable content');
    const width = Math.max(...layers.map((layer) => layer.width)) + 32;
    const height = 32 + layers.reduce((sum, layer) => sum + layer.height, 0) + Math.max(0, layers.length - 1) * 24;
    const output = global.document.createElement('canvas');
    output.width = width;
    output.height = height;
    const context = output.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    let offsetY = 16;
    for (const layer of layers) {
      context.drawImage(layer, 16, offsetY);
      offsetY += layer.height + 24;
    }
    return new Promise((resolve, reject) => {
      output.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('draft PNG render failed'))), 'image/png');
    });
  }

  global.DraftDocumentNative = Object.freeze({
    DRAW_MODE,
    WIDTH_DP,
    HIGHLIGHTER_ALPHA,
    emptyDocument,
    isOrientation,
    drawModeForTool,
    toolForDrawMode,
    widthForStroke,
    newPathId,
    layerFromStrokes,
    layerToStrokes,
    parse,
    serialize,
    isEmpty,
    drawPath,
    renderPng,
  });
})(globalThis);
