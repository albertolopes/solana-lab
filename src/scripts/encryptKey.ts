import { encrypt } from '../utils/crypto';

const args = process.argv.slice(2);
const privateKey = args[0];

if (!privateKey) {
    console.error('Usage: ts-node src/scripts/encryptKey.ts <PRIVATE_KEY>');
    process.exit(1);
}

try {
    const encrypted = encrypt(privateKey);
    console.log('\n--- ENCRYPTED KEY ---');
    console.log(encrypted);
    console.log('---------------------\n');
    console.log('Insert this value into the "encryptedPrivateKey" column of the "UserWallet" table.');
} catch (error) {
    console.error('Encryption failed:', error);
}
