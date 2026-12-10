import { formatINR } from './format';

export interface TicketPdfDishLine {
  name: string;
  quantity: number;
  lineTotalINR: number;
}

export interface TicketPdfInput {
  date: string;
  time: string;
  guests: number;
  seatingLabel: string;
  guestName: string;
  selectedOfferTitle?: string;
  specialRequests?: string;
  smsReminderLabels?: string[];
  preorderLines: TicketPdfDishLine[];
  preorderTotalINR: number;
  referenceCode?: string;
  venueSubtitle?: string;
}

function readThemePalette() {
  if (typeof window === 'undefined') {
    return {
      wine: '#45151F',
      cherry: '#681F2D',
      gold: '#B79558',
      goldDarkText: '#856525',
      goldBorder: '#B79558',
      goldSubtle: 'rgba(183, 149, 88, 0.35)',
      ivory: '#F6F0E6',
      creamCard: '#F1E6D4',
      creamMuted: '#E9D8BA',
      espresso: '#29201D',
      muted: '#5D4C44',
      tomato: '#B63E2A',
    };
  }
  const cs = getComputedStyle(document.documentElement);
  const pick = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
  return {
    wine: pick('--wine', '#45151F'),
    cherry: pick('--cherry', '#681F2D'),
    gold: pick('--gold', '#B79558'),
    goldDarkText: '#856525',
    goldBorder: '#C7A35D',
    goldSubtle: 'rgba(199, 163, 93, 0.38)',
    ivory: pick('--ivory', '#F6F0E6'),
    creamCard: '#F1E6D4',
    creamMuted: pick('--cream', '#E9D8BA'),
    espresso: pick('--espresso', '#29201D'),
    muted: '#5D4C44',
    tomato: '#B63E2A',
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | [number, number, number, number],
) {
  const [tl, tr, br, bl] = typeof r === 'number' ? [r, r, r, r] : r;
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  trackingPx: number,
) {
  let cursorX = x;
  for (const ch of text) {
    ctx.fillText(ch, cursorX, y);
    cursorX += ctx.measureText(ch).width + trackingPx;
  }
}

function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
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
  return lines.length > 0 ? lines : ['—'];
}

function encodeAscii(str: string): Uint8Array {
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    bytes[i] = str.charCodeAt(i) & 0xff;
  }
  return bytes;
}

/**
 * Wraps a JPEG byte stream inside a clean, self-contained single-page PDF 1.4 binary.
 */
export function buildPdfFromJpegBytes(
  jpegBytes: Uint8Array,
  pixelWidth: number,
  pixelHeight: number,
): Uint8Array {
  const pageWidthPt = 468; // 6.5 in card width
  const pageHeightPt = Math.round((pageWidthPt * pixelHeight) / pixelWidth);

  const contentStream = `q\n${pageWidthPt} 0 0 ${pageHeightPt} 0 0 cm\n/Im0 Do\nQ\n`;
  const obj1 = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
  const obj2 = '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n';
  const obj3 = `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidthPt} ${pageHeightPt}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`;
  const obj4Header = `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pixelWidth} /Height ${pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`;
  const obj4Footer = '\nendstream\nendobj\n';
  const obj5 = `5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`;

  const headerBytes = encodeAscii('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const b1 = encodeAscii(obj1);
  const b2 = encodeAscii(obj2);
  const b3 = encodeAscii(obj3);
  const b4h = encodeAscii(obj4Header);
  const b4f = encodeAscii(obj4Footer);
  const b5 = encodeAscii(obj5);

  const offsets: number[] = [];
  let cursor = headerBytes.length;
  offsets.push(cursor);
  cursor += b1.length;
  offsets.push(cursor);
  cursor += b2.length;
  offsets.push(cursor);
  cursor += b3.length;
  offsets.push(cursor);
  cursor += b4h.length + jpegBytes.length + b4f.length;
  offsets.push(cursor);
  cursor += b5.length;

  const xrefOffset = cursor;
  const xrefLines = [
    'xref\n',
    '0 6\n',
    '0000000000 65535 f \n',
    ...offsets.map((off) => `${String(off).padStart(10, '0')} 00000 n \n`),
    'trailer\n',
    '<< /Size 6 /Root 1 0 R >>\n',
    'startxref\n',
    `${xrefOffset}\n`,
    '%%EOF\n',
  ];
  const trailerBytes = encodeAscii(xrefLines.join(''));

  const totalLen = cursor + trailerBytes.length;
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const chunk of [headerBytes, b1, b2, b3, b4h, jpegBytes, b4f, b5, trailerBytes]) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  return out;
}

/**
 * Pure-vector ASCII fallback PDF generator for headless environments without Canvas 2D (e.g. jsdom).
 */
export function buildVectorFallbackPdfBytes(input: TicketPdfInput): Uint8Array {
  const safeAscii = (s: string) =>
    s
      .replace(/₹/g, 'INR ')
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/[()\\]/g, '\\$&');

  const lines: string[] = [
    'PASTALICIOUS - RESERVATION REQUEST TICKET',
    `Ticket: ${input.referenceCode ?? 'Draft Ticket'}`,
    `Date: ${input.date || '-'}   Time: ${input.time || '-'}`,
    `Party Size: ${input.guests} ${input.guests === 1 ? 'Guest' : 'Guests'}`,
    `Seating Zone: ${input.seatingLabel || '-'}`,
    `Guest Name: ${input.guestName.trim() || 'To be entered'}`,
  ];
  if (input.selectedOfferTitle) {
    lines.push(`Selected Experience: ${input.selectedOfferTitle}`);
  }
  if (input.smsReminderLabels && input.smsReminderLabels.length > 0) {
    lines.push(`SMS Reminders: ${input.smsReminderLabels.join(' | ')}`);
  }
  lines.push(`Pre-order Wishlist Total: ${formatINR(input.preorderTotalINR)}`);
  for (const item of input.preorderLines) {
    lines.push(`  - ${item.quantity}x ${item.name} (${formatINR(item.lineTotalINR)})`);
  }
  lines.push('Online Booking / Platform Fee: INR 0 (No hidden fees)');
  lines.push('Due Online Now: INR 0');
  lines.push('Request only - Applicable GST settled in dining room');

  const textOps = lines
    .map((line, idx) => `1 0 0 1 42 ${740 - idx * 24} Tm (${safeAscii(line)}) Tj`)
    .join('\n');

  const streamBody = [
    '0.964 0.941 0.902 rg 0 0 595 842 re f',
    '0.043 0.086 0.173 rg 28 700 539 102 re f',
    '0.894 0.725 0.392 rg',
    'BT /F1 18 Tf 1 0 0 1 42 764 Tm (Pastalicious Reservation Ticket) Tj ET',
    '0.161 0.125 0.114 rg',
    `BT /F1 11 Tf\n${textOps}\nET`,
  ].join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    `5 0 obj\n<< /Length ${streamBody.length} >>\nstream\n${streamBody}\nendstream\nendobj\n`,
  ];

  const header = '%PDF-1.4\n';
  const offsets: number[] = [];
  let cursor = header.length;
  for (const o of objects) {
    offsets.push(cursor);
    cursor += o.length;
  }
  const xref =
    `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n` +
    offsets.map((off) => `${String(off).padStart(10, '0')} 00000 n \n`).join('') +
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${cursor}\n%%EOF\n`;

  return encodeAscii(header + objects.join('') + xref);
}

function toPdfBlob(bytes: Uint8Array): Blob {
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: 'application/pdf' });
}

/**
 * Renders an exact high-DPI replica of the Pastalicious on-page reservation ticket card
 * into a downloadable single-page PDF document.
 */
export async function generateReservationTicketPdfBlob(input: TicketPdfInput): Promise<Blob> {
  if (
    typeof document === 'undefined' ||
    (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent))
  ) {
    return toPdfBlob(buildVectorFallbackPdfBytes(input));
  }

  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => undefined);
  }

  const palette = readThemePalette();
  const canvas = document.createElement('canvas');
  const scale = 2.4;
  const logicalW = 540;
  const outerPad = 24;
  const cardX = outerPad;
  const cardW = logicalW - outerPad * 2;
  const innerPad = 26;
  const contentW = cardW - innerPad * 2;

  const probeCtx = canvas.getContext('2d');
  if (!probeCtx) {
    return toPdfBlob(buildVectorFallbackPdfBytes(input));
  }

  // Measure dynamic sections cleanly before fixing canvas height
  probeCtx.font = 'italic 400 13px "DM Sans", sans-serif';
  const notesLines = input.specialRequests?.trim()
    ? wrapTextLines(probeCtx, input.specialRequests.trim(), contentW)
    : [];

  probeCtx.font = 'italic 400 12px "DM Sans", sans-serif';
  const emptyPreorderLines =
    input.preorderLines.length === 0
      ? wrapTextLines(
          probeCtx,
          'No dishes selected — request-only table reservation or compose your table online.',
          contentW,
        )
      : [];

  const headerH = 92;
  const gridBlockH = 128;
  const guestBlockH =
    66 +
    (input.selectedOfferTitle ? 48 : 0) +
    (notesLines.length > 0 ? 28 + notesLines.length * 18 : 0) +
    (input.smsReminderLabels && input.smsReminderLabels.length > 0 ? 48 : 0);

  const preorderRowsH =
    input.preorderLines.length > 0
      ? input.preorderLines.length * 22 + 8
      : emptyPreorderLines.length * 17 + 8;
  const preorderBlockH = 42 + preorderRowsH + 14;
  const feesAndFooterH = 150;
  const cardH = headerH + gridBlockH + guestBlockH + preorderBlockH + feesAndFooterH;
  const logicalH = outerPad * 2 + cardH;

  canvas.width = Math.round(logicalW * scale);
  canvas.height = Math.round(logicalH * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return toPdfBlob(buildVectorFallbackPdfBytes(input));
  }
  ctx.scale(scale, scale);

  // Sheet ground
  ctx.fillStyle = palette.ivory;
  ctx.fillRect(0, 0, logicalW, logicalH);

  // Subtle soft drop shadow behind ticket
  ctx.save();
  ctx.shadowColor = 'rgba(41, 32, 29, 0.14)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  drawRoundedRect(ctx, cardX, outerPad, cardW, cardH, 6);
  ctx.fillStyle = palette.creamCard;
  ctx.fill();
  ctx.restore();

  // Ticket body fill & border
  drawRoundedRect(ctx, cardX, outerPad, cardW, cardH, 6);
  ctx.fillStyle = palette.creamCard;
  ctx.fill();
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = palette.goldBorder;
  ctx.stroke();

  // Midnight Blue Ticket Header Band
  ctx.save();
  drawRoundedRect(ctx, cardX, outerPad, cardW, headerH, [6, 6, 0, 0]);
  ctx.clip();
  ctx.fillStyle = palette.wine;
  ctx.fillRect(cardX, outerPad, cardW, headerH);

  // Script Brand Mark
  ctx.fillStyle = palette.gold;
  ctx.font = '400 32px "Pinyon Script", "Cormorant Garamond", cursive';
  ctx.fillText('Pastalicious', cardX + innerPad, outerPad + 46);

  // Tracked uppercase subtitle
  ctx.fillStyle = palette.creamMuted;
  ctx.font = '500 10.5px "DM Sans", sans-serif';
  drawTrackedText(ctx, 'RESERVATION REQUEST', cardX + innerPad, outerPad + 70, 2.2);

  // Status / Reference Pill
  const badgeText = input.referenceCode ?? 'Draft Ticket';
  ctx.font = '500 11.5px "DM Sans", sans-serif';
  const badgeTextW = ctx.measureText(badgeText).width;
  const pillW = Math.max(96, badgeTextW + 28);
  const pillH = 28;
  const pillX = cardX + cardW - innerPad - pillW;
  const pillY = outerPad + 30;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 14);
  ctx.fillStyle = palette.cherry;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = palette.gold;
  ctx.stroke();
  ctx.fillStyle = palette.ivory;
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, pillX + pillW / 2, pillY + 18);
  ctx.textAlign = 'left';
  ctx.restore();

  // Dashed gold perforation directly under header
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1;
  ctx.strokeStyle = palette.gold;
  ctx.beginPath();
  ctx.moveTo(cardX, outerPad + headerH);
  ctx.lineTo(cardX + cardW, outerPad + headerH);
  ctx.stroke();
  ctx.restore();

  // Details Section
  let y = outerPad + headerH + 26;
  const col2X = cardX + innerPad + contentW / 2 + 6;

  const drawLabel = (label: string, xPos: number, yPos: number) => {
    ctx.fillStyle = palette.goldDarkText;
    ctx.font = '500 10px "DM Sans", sans-serif';
    drawTrackedText(ctx, label.toUpperCase(), xPos, yPos, 1.5);
  };

  drawLabel('Date', cardX + innerPad, y);
  drawLabel('Time', col2X, y);
  ctx.fillStyle = palette.espresso;
  ctx.font = '500 18px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(input.date || '—', cardX + innerPad, y + 22);
  ctx.fillText(input.time || '—', col2X, y + 22);

  y += 52;
  drawLabel('Party Size', cardX + innerPad, y);
  drawLabel('Seating Zone', col2X, y);
  ctx.fillStyle = palette.espresso;
  ctx.font = '500 18px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(
    `${input.guests} ${input.guests === 1 ? 'Guest' : 'Guests'}`,
    cardX + innerPad,
    y + 22,
  );
  ctx.fillText(input.seatingLabel || '—', col2X, y + 22);

  y += 40;
  ctx.strokeStyle = palette.goldSubtle;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cardX + innerPad, y);
  ctx.lineTo(cardX + cardW - innerPad, y);
  ctx.stroke();

  // Guest Name & Optional Rows
  y += 22;
  drawLabel('Guest Name', cardX + innerPad, y);
  ctx.fillStyle = palette.espresso;
  ctx.font = '600 14.5px "DM Sans", sans-serif';
  ctx.fillText(input.guestName.trim() || 'To be entered', cardX + innerPad, y + 20);
  y += 38;

  if (input.selectedOfferTitle) {
    y += 8;
    drawLabel('Selected Experience', cardX + innerPad, y);
    ctx.fillStyle = palette.tomato;
    ctx.font = '600 13.5px "DM Sans", sans-serif';
    ctx.fillText(input.selectedOfferTitle, cardX + innerPad, y + 19);
    y += 40;
  }

  if (notesLines.length > 0) {
    y += 8;
    drawLabel('Special Requests', cardX + innerPad, y);
    ctx.fillStyle = palette.muted;
    ctx.font = 'italic 400 13px "DM Sans", sans-serif';
    notesLines.forEach((line, i) => {
      ctx.fillText(line, cardX + innerPad, y + 19 + i * 18);
    });
    y += 22 + notesLines.length * 18;
  }

  if (input.smsReminderLabels && input.smsReminderLabels.length > 0) {
    y += 8;
    drawLabel('SMS Arrival Reminders', cardX + innerPad, y);
    ctx.fillStyle = palette.espresso;
    ctx.font = '500 12.5px "DM Sans", sans-serif';
    ctx.fillText(input.smsReminderLabels.join('  ·  '), cardX + innerPad, y + 19);
    y += 40;
  }

  ctx.strokeStyle = palette.goldSubtle;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cardX + innerPad, y);
  ctx.lineTo(cardX + cardW - innerPad, y);
  ctx.stroke();

  // Pre-order Wishlist Block
  y += 22;
  drawLabel('Pre-order Wishlist', cardX + innerPad, y);
  ctx.fillStyle = palette.espresso;
  ctx.font = '500 18.5px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(formatINR(input.preorderTotalINR), cardX + cardW - innerPad, y + 2);
  ctx.textAlign = 'left';

  y += 22;
  if (input.preorderLines.length === 0) {
    ctx.fillStyle = palette.muted;
    ctx.font = 'italic 400 12px "DM Sans", sans-serif';
    emptyPreorderLines.forEach((line, idx) => {
      ctx.fillText(line, cardX + innerPad, y + idx * 17);
    });
    y += emptyPreorderLines.length * 17 + 12;
  } else {
    ctx.font = '400 12.5px "DM Sans", sans-serif';
    for (const item of input.preorderLines) {
      ctx.fillStyle = palette.espresso;
      ctx.fillText(`${item.quantity} × ${item.name}`, cardX + innerPad, y);
      ctx.textAlign = 'right';
      ctx.font = '600 12.5px "DM Sans", sans-serif';
      ctx.fillText(formatINR(item.lineTotalINR), cardX + cardW - innerPad, y);
      ctx.textAlign = 'left';
      ctx.font = '400 12.5px "DM Sans", sans-serif';
      y += 22;
    }
    y += 8;
  }

  // Perforated horizontal dashed divider + side ticket notches
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1;
  ctx.strokeStyle = palette.goldBorder;
  ctx.beginPath();
  ctx.moveTo(cardX + innerPad, y);
  ctx.lineTo(cardX + cardW - innerPad, y);
  ctx.stroke();
  ctx.restore();

  // Left & Right ticket punch notches
  for (const notchX of [cardX, cardX + cardW]) {
    ctx.fillStyle = palette.ivory;
    ctx.beginPath();
    ctx.arc(notchX, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Transparent Fees Box
  y += 18;
  const boxH = 54;
  drawRoundedRect(ctx, cardX + innerPad, y, contentW, boxH, 4);
  ctx.fillStyle = palette.ivory;
  ctx.fill();
  ctx.strokeStyle = palette.goldSubtle;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = palette.muted;
  ctx.font = '400 11.5px "DM Sans", sans-serif';
  ctx.fillText('Online Booking / Platform Fee', cardX + innerPad + 14, y + 21);
  ctx.fillText('Due Online Now', cardX + innerPad + 14, y + 41);

  ctx.fillStyle = palette.espresso;
  ctx.font = '600 11.5px "DM Sans", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('₹0 (No hidden fees)', cardX + cardW - innerPad - 14, y + 21);
  ctx.fillText('₹0', cardX + cardW - innerPad - 14, y + 41);
  ctx.textAlign = 'left';

  // Footer
  y += boxH + 24;
  ctx.fillStyle = palette.muted;
  ctx.font = '400 11px "DM Sans", sans-serif';
  ctx.fillText('Request only · Applicable GST settled in dining room', cardX + innerPad, y);

  if (input.venueSubtitle) {
    ctx.fillStyle = palette.goldDarkText;
    ctx.font = '500 10.5px "DM Sans", sans-serif';
    ctx.fillText(input.venueSubtitle, cardX + innerPad, y + 18);
  }

  const dataUrl = canvas.toDataURL('image/jpeg', 0.96);
  const base64 = dataUrl.split(',')[1] ?? '';
  const binStr = atob(base64);
  const jpegBytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    jpegBytes[i] = binStr.charCodeAt(i);
  }

  const pdfBytes = buildPdfFromJpegBytes(jpegBytes, canvas.width, canvas.height);
  return toPdfBlob(pdfBytes);
}

export async function downloadReservationTicketPdf(input: TicketPdfInput): Promise<void> {
  const blob = await generateReservationTicketPdfBlob(input);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `pastalicious-ticket-${input.referenceCode ?? 'draft'}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
