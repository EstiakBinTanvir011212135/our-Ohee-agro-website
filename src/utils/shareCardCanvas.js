import { formatPrice, formatWeight } from './formatters';

function loadImageSafe(src) {
  return new Promise((resolve) => {
    if (!src || typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function drawImageCover(ctx, img, x, y, width, height) {
  const imgRatio = img.width / img.height;
  const targetRatio = width / height;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > targetRatio) {
    sw = img.height * targetRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / targetRatio;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, width, height);
}

function wrapTextLines(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function renderShowcaseCardDataUrl({
  animal,
  language = 'bn',
  format = 'square',
  buyerName = '',
  weightHidden = false,
} = {}) {
  const isStory = format === 'story';
  const width = 1080;
  const height = isStory ? 1920 : 1080;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  // Background deep forest luxury gradient
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#0F271D');
  bgGrad.addColorStop(0.5, '#1B4332');
  bgGrad.addColorStop(1, '#10291E');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle gold radial glow top-right
  const glow = ctx.createRadialGradient(width * 0.85, height * 0.14, 20, width * 0.85, height * 0.14, 520);
  glow.addColorStop(0, 'rgba(212, 163, 115, 0.22)');
  glow.addColorStop(1, 'rgba(212, 163, 115, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Outer gold editorial frame
  ctx.strokeStyle = 'rgba(212, 163, 115, 0.45)';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 36, 36, width - 72, height - 72, 32);
  ctx.stroke();

  const fontStack =
    language === 'bn'
      ? "'Hind Siliguri', 'Plus Jakarta Sans', sans-serif"
      : "'Plus Jakarta Sans', 'Hind Siliguri', sans-serif";

  // Top Header: Brand + Organic Certified tagline
  const topY = isStory ? 110 : 88;
  ctx.fillStyle = '#D4A373';
  ctx.font = `700 ${isStory ? 24 : 21}px ${fontStack}`;
  ctx.fillText(
    language === 'bn'
      ? 'ওহি অ্যাগ্রো · ১০০% প্রাকৃতিক ও হরমোনমুক্ত খামার'
      : 'OHEE AGRO · 100% ORGANIC & HORMONE-FREE FARM',
    76,
    topY
  );

  ctx.fillStyle = '#FAF9F6';
  ctx.font = `700 ${isStory ? 56 : 44}px 'Plus Jakarta Sans', sans-serif`;
  ctx.fillText('Ohee Agro', 76, topY + (isStory ? 62 : 50));

  // Tag badge top-right
  const tagText = animal?.tag || animal?.tagId || '#OA-101';
  ctx.font = `700 ${isStory ? 28 : 24}px 'Plus Jakarta Sans', sans-serif`;
  const tagW = Math.max(148, ctx.measureText(tagText).width + 44);
  drawRoundedRect(ctx, width - 76 - tagW, topY - 12, tagW, 56, 14);
  ctx.fillStyle = '#D4A373';
  ctx.fill();
  ctx.fillStyle = '#1B4332';
  ctx.textAlign = 'center';
  ctx.fillText(tagText, width - 76 - tagW / 2, topY + 25);
  ctx.textAlign = 'left';

  // Photo Card
  const photoX = 76;
  const photoY = isStory ? 250 : 190;
  const photoW = width - 152;
  const photoH = isStory ? 700 : 410;

  ctx.save();
  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 26);
  ctx.clip();

  const loadedImg = await loadImageSafe(animal?.image);
  if (loadedImg) {
    drawImageCover(ctx, loadedImg, photoX, photoY, photoW, photoH);
  } else {
    ctx.fillStyle = '#143326';
    ctx.fillRect(photoX, photoY, photoW, photoH);
  }

  // Bottom dark scrim on photo
  const scrim = ctx.createLinearGradient(0, photoY + photoH * 0.55, 0, photoY + photoH);
  scrim.addColorStop(0, 'rgba(15, 39, 29, 0)');
  scrim.addColorStop(1, 'rgba(15, 39, 29, 0.85)');
  ctx.fillStyle = scrim;
  ctx.fillRect(photoX, photoY, photoW, photoH);
  ctx.restore();

  // Gold hairline around photo
  ctx.strokeStyle = 'rgba(212, 163, 115, 0.55)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 26);
  ctx.stroke();

  // Optional Buyer Lockup Banner on Photo bottom-left or below header
  const animalName =
    animal?.name?.[language] || animal?.[`name_${language}`] || animal?.name_en || 'Qurbani Selection';
  const animalBreed =
    animal?.breed?.[language] || animal?.[`breed_${language}`] || animal?.breed_en || '';
  const animalTeeth =
    animal?.teeth?.[language] || animal?.[`teeth_${language}`] || animal?.teeth_en || '';
  const weightText = weightHidden
    ? language === 'bn'
      ? '??? কেজি (কনটেস্ট!)'
      : '??? KG (Contest!)'
    : formatWeight(animal?.liveWeightKg || 0, language);
  const priceText = formatPrice(animal?.priceBdt ?? animal?.priceBDT ?? 0, language);

  let cursorY = photoY + photoH + (isStory ? 84 : 58);

  if (buyerName && buyerName.trim()) {
    ctx.fillStyle = '#D4A373';
    ctx.font = `700 ${isStory ? 28 : 22}px ${fontStack}`;
    ctx.fillText(
      language === 'bn'
        ? `নির্বাচন করেছেন: ${buyerName.trim()}`
        : `Selected by: ${buyerName.trim()}`,
      76,
      cursorY
    );
    cursorY += isStory ? 62 : 44;
  }

  ctx.fillStyle = '#FAF9F6';
  ctx.font = `700 ${isStory ? 54 : 40}px ${fontStack}`;
  const nameLines = wrapTextLines(ctx, animalName, width - 152).slice(0, 2);
  nameLines.forEach((line) => {
    ctx.fillText(line, 76, cursorY);
    cursorY += isStory ? 64 : 48;
  });

  // 3-Column Spec Bar
  cursorY += isStory ? 28 : 12;
  const specBoxH = isStory ? 168 : 124;
  drawRoundedRect(ctx, 76, cursorY, width - 152, specBoxH, 20);
  ctx.fillStyle = 'rgba(250, 249, 246, 0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(212, 163, 115, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const specs = [
    { label: language === 'bn' ? 'জাত ও বয়স' : 'Breed & Age', val: `${animalBreed} · ${animalTeeth}` },
    { label: language === 'bn' ? 'লাইভ ওজন' : 'Live Weight', val: weightText },
    { label: language === 'bn' ? 'নির্ধারিত মূল্য' : 'Farm Price', val: priceText },
  ];

  const colW = (width - 152) / 3;
  specs.forEach((spec, idx) => {
    const cx = 76 + idx * colW + 26;
    if (idx > 0) {
      ctx.strokeStyle = 'rgba(250, 249, 246, 0.14)';
      ctx.beginPath();
      ctx.moveTo(76 + idx * colW, cursorY + 24);
      ctx.lineTo(76 + idx * colW, cursorY + specBoxH - 24);
      ctx.stroke();
    }
    ctx.fillStyle = '#D4A373';
    ctx.font = `600 ${isStory ? 22 : 17}px ${fontStack}`;
    ctx.fillText(spec.label, cx, cursorY + (isStory ? 54 : 42));

    ctx.fillStyle = '#FAF9F6';
    ctx.font = `700 ${isStory ? 30 : 23}px ${fontStack}`;
    const trimmedVal = spec.val.length > 22 ? `${spec.val.slice(0, 21)}…` : spec.val;
    ctx.fillText(trimmedVal, cx, cursorY + (isStory ? 110 : 84));
  });

  // Viral Signature Banner
  cursorY += specBoxH + (isStory ? 56 : 30);
  const quoteH = isStory ? 170 : 104;
  drawRoundedRect(ctx, 76, cursorY, width - 152, quoteH, 20);
  ctx.fillStyle = '#D4A373';
  ctx.fill();

  ctx.fillStyle = '#1B4332';
  ctx.font = `700 ${isStory ? 34 : 24}px ${fontStack}`;
  const signatureHeadline =
    language === 'bn'
      ? 'ওহি অ্যাগ্রো থেকে নির্বাচিত — ১০০% প্রাকৃতিক ও হরমোনমুক্ত'
      : 'Selected from Ohee Agro — 100% Organic & Hormone-Free';
  const sigLines = wrapTextLines(ctx, signatureHeadline, width - 220);
  const visibleSigLines = sigLines.slice(0, 2);
  const sigLineStep = isStory ? 44 : 30;
  const startSigY =
    visibleSigLines.length === 1
      ? cursorY + quoteH / 2 + (isStory ? 11 : 8)
      : cursorY + (isStory ? 72 : 44);
  visibleSigLines.forEach((line, i) => {
    ctx.fillText(line, 108, startSigY + i * sigLineStep);
  });

  // Footer
  const footerY = height - 76;
  ctx.fillStyle = 'rgba(250, 249, 246, 0.78)';
  ctx.font = `600 ${isStory ? 24 : 18}px ${fontStack}`;
  ctx.fillText(
    language === 'bn'
      ? 'facebook.com/OheeAgro · তারাকান্দি, জামালপুর · ডিজিটাল স্কেল ও ভেট সনদপ্রাপ্ত'
      : 'facebook.com/OheeAgro · Tarakandi, Jamalpur · Digital Scale & Vet Certified',
    76,
    footerY
  );

  return canvas.toDataURL('image/png');
}
