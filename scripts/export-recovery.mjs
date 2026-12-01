// Local test identity migration. Exports only derived encryption keys; never the mnemonic or signing keys.
import { readFile, writeFile, mkdir, chmod } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { deriveSealKeys } from '@qorechain/qoreseal';
import { deriveClassicalKey, addressFromPublicKey } from '@qorechain/qoresign';
import { encodeKeys } from '../src/package.mjs';
const name = process.argv[2];
if (!['engineer', 'outsider'].includes(name))
    throw Error('Use engineer or outsider only.');
const saved = JSON.parse(await readFile(join(homedir(), '.config', 'qday-w3', `${name}.json`), 'utf8'));
const classical = deriveClassicalKey({ mnemonic: saved.mnemonic });
const address = addressFromPublicKey(classical.publicKey, 'secp256k1').bech32;
const keys = deriveSealKeys({ mnemonic: saved.mnemonic, index: saved.kemIndex ?? 0 });
const dir = join(homedir(), '.config', 'repro');
await mkdir(dir, { recursive: true, mode: 0o700 });
await chmod(dir, 0o700);
const file = join(dir, `${name}.recovery.json`);
await writeFile(file, JSON.stringify({ schema: 'repro.recovery.v1', address, keys: encodeKeys(keys) }), { mode: 0o600, flag: 'wx' });
console.log('Recovery file created locally:', file);
console.log('Address:', address);
console.log('Keep this file private. Never upload to GitHub or send to anyone.');
