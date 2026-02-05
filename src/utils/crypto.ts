import crypto from 'crypto';
import { CONFIG } from '../config';

const ALGORITHM = 'aes-256-cbc';
// Ensure we have a consistent secret. In prod this should be a robust env var.
// Fallback is just for dev/test safety against crashes, but valid key is needed for decryption.
const ENCRYPTION_KEY = crypto.scryptSync(CONFIG.PRIVATE_KEY || 'default_secret_salt', 'salt', 32);
const IV_LENGTH = 16;

export const encrypt = (text: string): string => {
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
    let encrypted = cipher.update(text);
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    return iv.toString('hex') + ':' + encrypted.toString('hex');
};

export const decrypt = (text: string): string => {
    const textParts = text.split(':');
    const iv = Buffer.from(textParts.shift()!, 'hex');
    const encryptedText = Buffer.from(textParts.join(':'), 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
};
