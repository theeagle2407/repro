import { MsgSend } from 'cosmjs-types/cosmos/bank/v1beta1/tx';
import { connectFundingWallet, fundReceiving } from './wallet.mjs';
import { identityAddress } from './identity-ui.mjs';
const $ = id => document.getElementById(id);
let connected = null, busy = false, epoch = 0;
const say = (message, kind = '') => { $('wallet-status').textContent = message; $('wallet-status').className = kind; };
function paint() { const ready = !!connected; $('wallet-connect').hidden = ready; $('wallet-disconnect').hidden = !ready; $('wallet-address').hidden = !ready; $('wallet-address').textContent = connected ?? ''; $('wallet-transfer').hidden = !ready; for (const id of ['wallet-connect', 'wallet-fund', 'wallet-disconnect'])
    $(id).disabled = busy; }
function reset() { epoch++; connected = null; paint(); say('Wallet disconnected from Repro.'); }
export function mountWallet() { paint(); $('wallet-connect').onclick = async () => { if (busy)
    return; busy = true; const g = ++epoch; paint(); try {
    const a = await connectFundingWallet(window.qorex?.native);
    if (g !== epoch)
        return;
    connected = a;
    say('Funding wallet connected.', 'good');
}
catch (e) {
    if (g === epoch)
        say(e.code === 4001 ? 'Connection cancelled.' : e.message, 'bad');
}
finally {
    busy = false;
    paint();
} }; $('wallet-disconnect').onclick = reset; window.addEventListener('qorex_keystorechange', reset); $('identity-lock').addEventListener('click', reset); $('wallet-fund').onclick = async () => { if (busy || !connected)
    return; const to = identityAddress(); if (!to) {
    say('Unlock receiving first.', 'bad');
    return;
} const g = epoch; busy = true; paint(); try {
    const r = await fundReceiving({ provider: window.qorex?.native, from: connected, to, amount: $('wallet-amount').value, encode: m => MsgSend.encode(m).finish() });
    if (g === epoch)
        say(`Transfer submitted: ${r.txHash}. Refresh receiving status before registering. ${r.shield === 'downgraded' ? 'Wallet reported a downgraded signature.' : ''}`, 'good');
}
catch (e) {
    if (g === epoch)
        say(e.code === 4001 ? 'Transfer cancelled.' : e.message, 'bad');
}
finally {
    busy = false;
    paint();
} }; }
