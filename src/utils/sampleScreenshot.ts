/**
 * Generates a realistic, high-contrast PNG screenshot of a fake bank KYC SMS
 * directly in the browser via HTML5 Canvas so users can test Screenshot OCR +
 * bounding-box highlighting in one click without external image URLs.
 */
export function generateSampleScamScreenshot(): {
  dataUrl: string;
  base64: string;
  mimeType: string;
  fileName: string;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 760;
  canvas.height = 900;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas not supported in this browser.');
  }

  // Phone chat backdrop
  ctx.fillStyle = '#ECE5DD';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Top header bar
  ctx.fillStyle = '#075E54';
  ctx.fillRect(0, 0, canvas.width, 118);

  // Avatar circle
  ctx.fillStyle = '#D1FAE5';
  ctx.beginPath();
  ctx.arc(68, 60, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#065F46';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('SB', 51, 68);

  // Sender name + suspicious phone number
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('SBI_KYC_HELP_DESK', 116, 52);
  ctx.fillStyle = '#D1FAE5';
  ctx.font = '20px monospace';
  ctx.fillText('+91 98201 44519 · Unverified Business', 116, 86);

  // Date pill
  ctx.fillStyle = '#DCE8E6';
  ctx.fillRect(290, 142, 180, 36);
  ctx.fillStyle = '#374151';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('TODAY, 11:42 AM', 306, 166);

  // Incoming scam bubble
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(42, 204, 650, 560);
  ctx.strokeStyle = '#D1D5DB';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 204, 650, 560);

  // Forwarded banner
  ctx.fillStyle = '#6B7280';
  ctx.font = 'italic 20px sans-serif';
  ctx.fillText('>> Forwarded many times', 72, 248);

  // Red urgent warning header inside bubble
  ctx.fillStyle = '#B91C1C';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('URGENT: ACCOUNT BLOCKED TODAY!', 72, 304);

  // Body lines
  ctx.fillStyle = '#111827';
  ctx.font = '24px sans-serif';
  const lines = [
    'Dear Customer, your SBI YONO bank',
    'account will be SUSPENDED within 2 hours',
    'because your PAN KYC is expired.',
    '',
    'Click immediately to verify and avoid',
    'Rs. 5,000 penalty:',
  ];
  let y = 358;
  for (const line of lines) {
    ctx.fillText(line, 72, y);
    y += 38;
  }

  // Suspicious phishing link
  ctx.fillStyle = '#1D4ED8';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('http://sbi-kyc-update-alert.xyz/otp', 72, 594);

  // OTP / AnyDesk demand
  ctx.fillStyle = '#111827';
  ctx.font = '24px sans-serif';
  ctx.fillText('Or install AnyDesk app and share your', 72, 654);
  ctx.fillText('6-digit OTP with officer +91 98201 44519.', 72, 692);

  // Timestamp
  ctx.fillStyle = '#6B7280';
  ctx.font = '18px sans-serif';
  ctx.fillText('11:42 AM', 585, 742);

  // Bottom bar
  ctx.fillStyle = '#F3F4F6';
  ctx.fillRect(0, 810, canvas.width, 90);
  ctx.fillStyle = '#9CA3AF';
  ctx.font = '22px sans-serif';
  ctx.fillText('Type a message...', 48, 862);

  const dataUrl = canvas.toDataURL('image/png');
  const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');

  return {
    dataUrl,
    base64,
    mimeType: 'image/png',
    fileName: 'sample-scam-screenshot.png',
  };
}
