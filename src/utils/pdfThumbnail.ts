import type * as pdfjsLib from 'pdfjs-dist';

let pdfjsLoaderPromise: Promise<typeof pdfjsLib> | null = null;
async function loadPdfJs() {
  if (!pdfjsLoaderPromise) {
    pdfjsLoaderPromise = Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]).then(([lib, workerMod]) => {
      lib.GlobalWorkerOptions.workerSrc = workerMod.default;
      return lib;
    });
  }
  return pdfjsLoaderPromise;
}

const THUMB_WIDTH = 640;
const THUMB_HEIGHT = 360;
const MAX_THUMB_DATA_URL_LEN = 210_000;

/**
 * Renders the top/cover of page 1 of a PDF into a 16:9 YouTube-style JPEG thumbnail data URL.
 */
export async function generatePdfFirstPageThumbnail(source: {
  file?: File;
  bytes?: Uint8Array;
  url?: string;
}): Promise<string | null> {
  let activeDoc: pdfjsLib.PDFDocumentProxy | null = null;
  let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;

  try {
    const pdfjs = await loadPdfJs();
    let pdfBytes: Uint8Array | undefined = source.bytes;
    if (!pdfBytes && source.file) {
      const buf = await source.file.arrayBuffer();
      pdfBytes = new Uint8Array(buf);
    }

    if (pdfBytes) {
      loadingTask = pdfjs.getDocument({ data: pdfBytes.slice() });
    } else if (source.url) {
      loadingTask = pdfjs.getDocument({ url: source.url });
    } else {
      return null;
    }

    activeDoc = await loadingTask.promise;
    if (!activeDoc || activeDoc.numPages < 1) return null;

    const page = await activeDoc.getPage(1);
    const baseViewport = page.getViewport({ scale: 1 });
    const scale = Math.max(THUMB_WIDTH / Math.max(1, baseViewport.width), 1.15);
    const renderViewport = page.getViewport({ scale });

    const pageCanvas = document.createElement('canvas');
    pageCanvas.width = Math.max(1, Math.floor(renderViewport.width));
    pageCanvas.height = Math.max(1, Math.floor(renderViewport.height));
    const pageCtx = pageCanvas.getContext('2d');
    if (!pageCtx) return null;

    pageCtx.fillStyle = '#FFFFFF';
    pageCtx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);

    await page.render({
      canvas: pageCanvas,
      canvasContext: pageCtx,
      viewport: renderViewport,
    }).promise;

    // Fit cleanly into a crisp 16:9 YouTube-style thumbnail frame anchored to the top cover
    const outCanvas = document.createElement('canvas');
    outCanvas.width = THUMB_WIDTH;
    outCanvas.height = THUMB_HEIGHT;
    const outCtx = outCanvas.getContext('2d');
    if (!outCtx) return null;

    outCtx.fillStyle = '#FFFFFF';
    outCtx.fillRect(0, 0, THUMB_WIDTH, THUMB_HEIGHT);

    const srcAspect = pageCanvas.width / Math.max(1, pageCanvas.height);
    const targetAspect = THUMB_WIDTH / THUMB_HEIGHT;

    let sx = 0;
    let sy = 0;
    let sw = pageCanvas.width;
    let sh = pageCanvas.height;

    if (srcAspect > targetAspect) {
      sw = Math.floor(pageCanvas.height * targetAspect);
      sx = Math.floor((pageCanvas.width - sw) / 2);
    } else {
      // Portrait PDF page: crop the top 16:9 header/cover region cleanly
      sh = Math.min(pageCanvas.height, Math.floor(pageCanvas.width / targetAspect));
      sy = 0;
    }

    outCtx.drawImage(pageCanvas, sx, sy, sw, sh, 0, 0, THUMB_WIDTH, THUMB_HEIGHT);

    for (const quality of [0.84, 0.72, 0.58]) {
      const dataUrl = outCanvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= MAX_THUMB_DATA_URL_LEN) {
        return dataUrl;
      }
    }
    return outCanvas.toDataURL('image/jpeg', 0.45).slice(0, MAX_THUMB_DATA_URL_LEN);
  } catch {
    return null;
  } finally {
    if (activeDoc) {
      try {
        void activeDoc.cleanup();
      } catch {
        // Ignore cleanup error
      }
    }
    if (loadingTask) {
      try {
        void loadingTask.destroy();
      } catch {
        // Ignore destroy error
      }
    }
  }
}

/**
 * Compresses and center-crops an uploaded custom thumbnail image (PNG/JPG/WebP) to 16:9 (640x360).
 */
export function compressThumbnailImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const isImg =
      file.type.startsWith('image/') ||
      /\.(png|jpe?g|webp)$/i.test(file.name);
    if (!isImg) {
      reject(new Error('Please select a valid JPG, PNG, or WebP image.'));
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      reject(new Error('Thumbnail image is too large (max 6 MB).'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = THUMB_WIDTH;
        canvas.height = THUMB_HEIGHT;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable.'));
          return;
        }
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, 0, THUMB_WIDTH, THUMB_HEIGHT);

        const srcAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const targetAspect = THUMB_WIDTH / THUMB_HEIGHT;
        let sx = 0;
        let sy = 0;
        let sw = img.naturalWidth;
        let sh = img.naturalHeight;

        if (srcAspect > targetAspect) {
          sw = Math.floor(img.naturalHeight * targetAspect);
          sx = Math.floor((img.naturalWidth - sw) / 2);
        } else {
          sh = Math.floor(img.naturalWidth / targetAspect);
          sy = Math.floor((img.naturalHeight - sh) / 2);
        }

        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, THUMB_WIDTH, THUMB_HEIGHT);

        for (const q of [0.85, 0.72, 0.58]) {
          const out = canvas.toDataURL('image/jpeg', q);
          if (out.length <= MAX_THUMB_DATA_URL_LEN) {
            resolve(out);
            return;
          }
        }
        resolve(canvas.toDataURL('image/jpeg', 0.45));
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not load the selected image file.'));
    };
    img.src = objectUrl;
  });
}
