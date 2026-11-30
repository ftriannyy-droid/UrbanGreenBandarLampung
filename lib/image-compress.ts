const MAX_WIDTH = 1024;
const MAX_DATA_URL_BYTES = 245 * 1024;

function estimateBytes(dataUrl: string): number {
  const idx = dataUrl.indexOf(",");
  if (idx === -1) return dataUrl.length;
  return Math.floor(((dataUrl.length - idx - 1) * 3) / 4);
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Gagal membaca berkas gambar."));
    };
    img.src = objectUrl;
  });
}

export async function compressImageToDataUrl(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Format foto harus JPEG, PNG, atau WebP.");
  }

  const img = await loadImage(file);
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > MAX_WIDTH) {
    height = Math.round((height * MAX_WIDTH) / width);
    width = MAX_WIDTH;
  }

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Browser tidak mendukung pemrosesan gambar.");
  }

  const qualities = [0.7, 0.55, 0.4, 0.28];
  let currentWidth = width;
  let currentHeight = height;

  for (let scaleAttempt = 0; scaleAttempt < 3; scaleAttempt++) {
    canvas.width = currentWidth;
    canvas.height = currentHeight;
    ctx.clearRect(0, 0, currentWidth, currentHeight);
    ctx.drawImage(img, 0, 0, currentWidth, currentHeight);

    for (const q of qualities) {
      const dataUrl = canvas.toDataURL("image/jpeg", q);
      if (estimateBytes(dataUrl) <= MAX_DATA_URL_BYTES) {
        return dataUrl;
      }
    }

    currentWidth = Math.max(320, Math.round(currentWidth * 0.7));
    currentHeight = Math.max(240, Math.round(currentHeight * 0.7));
  }

  throw new Error(
    "Ukuran gambar terlalu besar setelah dikompresi. Pilih gambar yang lebih kecil."
  );
}

