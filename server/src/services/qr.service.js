import QRCode from 'qrcode';
import crypto from 'crypto';

/**
 * Generates a cryptographically secure, unique QR code payload
 * to prevent forgery.
 */
export const generateSecureQrCode = async (ticketId, buyerEmail) => {
  // Create a signed payload: ticketId + timestamp + HMAC signature
  const timestamp = Date.now();
  const secret = process.env.QR_SECRET_KEY || 'super-secret-qr-key-change-in-prod';
  
  const payload = `${ticketId}:${timestamp}`;
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  
  // The actual data encoded in the QR
  const qrData = JSON.stringify({
    t: ticketId,
    ts: timestamp,
    sig: signature,
    e: buyerEmail, // Email used for verification
  });

  // Generate Base64 QR Image
  const qrBase64 = await QRCode.toDataURL(qrData, {
    errorCorrectionLevel: 'H', // High error correction
    margin: 2,
    width: 400,
    color: { dark: '#000000', light: '#ffffff' },
  });

  return { qrData, qrBase64 };
};

/**
 * Verifies a scanned QR code at the gate
 */
export const verifyQrCode = (scannedData) => {
  try {
    const parsed = JSON.parse(scannedData);
    const secret = process.env.QR_SECRET_KEY || 'super-secret-qr-key-change-in-prod';
    const payload = `${parsed.t}:${parsed.ts}`;
    const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
    
    if (parsed.sig !== expectedSig) return { valid: false, reason: 'Invalid signature' };
    
    // Check if QR is expired (e.g., 24 hours after generation)
    const age = Date.now() - parsed.ts;
    if (age > 24 * 60 * 60 * 1000) return { valid: false, reason: 'QR expired' };
    
    return { valid: true, ticketId: parsed.t, email: parsed.e };
  } catch (e) {
    return { valid: false, reason: 'Malformed QR' };
  }
};
