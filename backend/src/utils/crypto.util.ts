import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
// In production, this MUST come from an environment variable and be 32 bytes.
const SECRET_KEY = process.env.ENCRYPTION_KEY || 'vOVH6sdmpNWjRRIqCc7rdxs01lwHzfr3';

/**
 * Encrypts a plain text string into an AES-256-GCM payload.
 */
export function encryptToken(text: string): string {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(SECRET_KEY), iv);
    
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const authTag = cipher.getAuthTag().toString('hex');
    
    // Format: iv:authTag:encryptedString
    return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

/**
 * Decrypts a payload created by encryptToken.
 * Gracefully falls back to raw string if it was not encrypted (helpful for migrations).
 */
export function decryptToken(encryptedText: string): string {
    if (!encryptedText || !encryptedText.includes(':')) {
        return encryptedText;
    }
    
    try {
        const parts = encryptedText.split(':');
        if (parts.length !== 3) return encryptedText;
        
        const iv = Buffer.from(parts[0], 'hex');
        const authTag = Buffer.from(parts[1], 'hex');
        const encrypted = parts[2];
        
        const decipher = crypto.createDecipheriv(ALGORITHM, Buffer.from(SECRET_KEY), iv);
        decipher.setAuthTag(authTag);
        
        let decrypted = decipher.update(encrypted, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        return decrypted;
    } catch (error) {
        console.error('Decryption failed, falling back to raw text', error);
        return encryptedText;
    }
}
