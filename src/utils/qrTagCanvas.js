import QRCode from 'qrcode';
import { buildAnimalDeepLinkUrl, normalizeAnimalTag } from './viralContestHelpers';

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

function loadQrImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });
}

/**
 * Generate a high-contrast QR Code PNG Data URL offline via `qrcode`.
 * @param {string} targetUrl
 * @returns {Promise<string>}
 */
export async function generateQrCodeDataUrl(targetUrl) {
  return QRCode.toDataURL(targetUrl, {
    width: 640,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#112A1F',
      light: '#FFFFFF',
    },
  });
}

/**
 * Render a 3.5in x 5in (1050x1500 px @ 300 DPI) waterproof-laminate-ready
 * printable Farm Ear-Tag Card PNG for offline printing.
 * @param {{
 *   tag: string;
 *   breedText: string;
 *   animalName?: string;
 *   origin?: string;
 * }} params
 * @returns {Promise<{ tagPngDataUrl: string; qrDataUrl: string; deepLinkUrl: string }>}
 */
export async function renderQrEarTagPng({ tag, breedText, animalName = '', origin = '' }) {
  const normalizedTag = normalizeAnimalTag(tag) || '#OA-101';
  const deepLinkUrl = buildAnimalDeepLinkUrl(
    normalizedTag,
    origin || (typeof window !== 'undefined' ? window.location.origin : 'https://oheeagro.com')
  );
  const qrDataUrl = await generateQrCodeDataUrl(deepLinkUrl);

  const width = 1050;
  const height = 1500;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  // Crisp laminate white background + outer dark green ear-tag border
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Outer cut guide
  ctx.strokeStyle = '#1B4332';
  ctx.lineWidth = 14;
  drawRoundedRect(ctx, 28, 28, width - 56, height - 56, 48);
  ctx.stroke();

  // Inner gold hairline
  ctx.strokeStyle = '#D4A373';
  ctx.lineWidth = 5;
  drawRoundedRect(ctx, 48, 48, width - 96, height - 96, 36);
  ctx.stroke();

  // Ear-tag punch hole guide circle at top center
  ctx.beginPath();
  ctx.arc(width / 2, 102, 22, 0, Math.PI * 2);
  ctx.fillStyle = '#FAF9F6';
  ctx.fill();
  ctx.strokeStyle = '#1B4332';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Deep forest header band
  drawRoundedRect(ctx, 74, 152, width - 148, 180, 26);
  ctx.fillStyle = '#1B4332';
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FAF9F6';
  ctx.font = "800 62px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText('OHEE AGRO', width / 2, 238);

  ctx.fillStyle = '#D4A373';
  ctx.font = "700 24px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText('100% ORGANIC · TARAKANDI, JAMALPUR', width / 2, 294);

  // Bold Ear-Tag ID Block
  ctx.fillStyle = '#1B4332';
  ctx.font = "900 112px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(normalizedTag, width / 2, 464);

  // Breed / Name Sub-header
  ctx.fillStyle = '#1F2937';
  ctx.font = "700 34px 'Hind Siliguri', 'Plus Jakarta Sans', sans-serif";
  const subLabel = animalName ? `${breedText} · ${animalName}` : breedText;
  const trimmedSub = subLabel.length > 36 ? `${subLabel.slice(0, 35)}…` : subLabel;
  ctx.fillText(trimmedSub, width / 2, 526);

  // Centered High-Contrast QR Frame
  const qrBoxSize = 580;
  const qrX = (width - qrBoxSize) / 2;
  const qrY = 580;
  drawRoundedRect(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#1B4332';
  ctx.lineWidth = 6;
  ctx.stroke();

  const qrImg = await loadQrImage(qrDataUrl);
  ctx.drawImage(qrImg, qrX + 24, qrY + 24, qrBoxSize - 48, qrBoxSize - 48);

  // Gold instruction footer badge
  drawRoundedRect(ctx, 84, 1205, width - 168, 165, 24);
  ctx.fillStyle = '#FAF9F6';
  ctx.fill();
  ctx.strokeStyle = '#D4A373';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#1B4332';
  ctx.font = "700 28px 'Hind Siliguri', 'Plus Jakarta Sans', sans-serif";
  ctx.fillText('ডিজিটাল স্বাস্থ্য পাসপোর্ট ও লাইভ দাম দেখতে স্ক্যান করুন', width / 2, 1265);

  ctx.fillStyle = '#9C6B3B';
  ctx.font = "700 24px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText('Scan for Digital Health Passport & Live Price', width / 2, 1318);

  ctx.fillStyle = '#4B5563';
  ctx.font = "600 20px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(deepLinkUrl.replace(/^https?:\/\//, ''), width / 2, 1422);

  return {
    tagPngDataUrl: canvas.toDataURL('image/png'),
    qrDataUrl,
    deepLinkUrl,
  };
}
