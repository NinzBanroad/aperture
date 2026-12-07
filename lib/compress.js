"use client";

function resolveFormat(file, format) {
  if (format === "original") {
    return file.type || "image/png";
  }
  return format;
}

function resolveFilename(original, mimeType) {
  const base = original.replace(/\.[^.]+$/, "");
  const ext = mimeType === "image/webp" ? "webp" : mimeType === "image/jpeg" ? "jpg" : "png";
  return `${base}_optimized.${ext}`;
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Failed to decode "${file.name}"`));
    };
    img.src = url;
  });
}

function computeDimensions(origW, origH, maxDimension) {
  if (!maxDimension || (origW <= maxDimension && origH <= maxDimension)) {
    return { w: origW, h: origH };
  }
  const ratio = maxDimension / Math.max(origW, origH);
  return { w: Math.round(origW * ratio), h: Math.round(origH * ratio) };
}

function drawToCanvas(img, w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, w, h);
  return canvas;
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("canvas.toBlob returned null"));
      },
      mimeType,
      quality / 100
    );
  });
}

async function binarySearchQuality(canvas, mimeType, targetBytes) {
  let lo = 1;
  let hi = 100;
  let best = null;

  for (let i = 0; i < 14; i++) {
    const mid = Math.round((lo + hi) / 2);
    const blob = await canvasToBlob(canvas, mimeType, mid);
    if (blob.size <= targetBytes) {
      best = { blob, quality: mid };
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}

export async function compressImage(file, settings) {
  const img = await loadImage(file);
  const mimeType = resolveFormat(file, settings.format);

  const { w, h } = computeDimensions(img.naturalWidth, img.naturalHeight, settings.maxDimension);
  let canvas = drawToCanvas(img, w, h);

  let blob;

  if (settings.targetSizeKB !== null) {
    const targetBytes = settings.targetSizeKB * 1024;

    if (mimeType === "image/png") {
      blob = await canvasToBlob(canvas, mimeType, 100);
      if (blob.size > targetBytes) {
        let scale = Math.sqrt(targetBytes / blob.size);
        let attempts = 0;
        while (blob.size > targetBytes && attempts < 10) {
          const sw = Math.max(1, Math.round(w * scale));
          const sh = Math.max(1, Math.round(h * scale));
          canvas = drawToCanvas(img, sw, sh);
          blob = await canvasToBlob(canvas, mimeType, 100);
          scale *= 0.85;
          attempts++;
        }
      }
    } else {
      const result = await binarySearchQuality(canvas, mimeType, targetBytes);
      if (result) {
        blob = result.blob;
      } else {
        let scale = 0.75;
        let found = false;
        for (let attempt = 0; attempt < 8; attempt++) {
          const sw = Math.max(1, Math.round(w * scale));
          const sh = Math.max(1, Math.round(h * scale));
          const scaledCanvas = drawToCanvas(img, sw, sh);
          const r = await binarySearchQuality(scaledCanvas, mimeType, targetBytes);
          if (r) {
            blob = r.blob;
            canvas = scaledCanvas;
            found = true;
            break;
          }
          scale *= 0.75;
        }
        if (!found) {
          const sw = Math.max(1, Math.round(w * scale));
          const sh = Math.max(1, Math.round(h * scale));
          canvas = drawToCanvas(img, sw, sh);
          blob = await canvasToBlob(canvas, mimeType, 1);
        }
      }
    }
  } else {
    blob = await canvasToBlob(canvas, mimeType, settings.quality);
  }

  const url = URL.createObjectURL(blob);
  return {
    blob,
    url,
    width: canvas.width,
    height: canvas.height,
    size: blob.size,
    filename: resolveFilename(file.name, mimeType),
  };
}
