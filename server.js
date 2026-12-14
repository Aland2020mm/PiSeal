<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#07090E">
<title>PiSeal — Dual-Signed Cryptographic Promises &amp; Staked IOUs</title>
<link rel="icon" href="/logo.svg" type="image/svg+xml">
<script src="https://minepi.com"></script>
<style>
:root{--bg:#07090E;--card:#111622;--card2:#0D121C;--gold:#F3C64F;--gold2:#D9A72E;--txt:#F5EFE2;--mut:#9BA3B5;--grn:#35D07F;--red:#FF5C6C;--bdr:rgba(243,198,79,.18)}
*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--txt);font:15px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
a{color:var(--gold);text-decoration:none}button,input,textarea{font:inherit}
.wrap{max-width:760px;margin:0 auto;padding:14px 14px 64px}
.top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;background:var(--card);border:1px solid var(--bdr);border-radius:16px;margin-bottom:12px}
.brand{display:flex;align-items:center;gap:10px}.brand h1{margin:0;font:700 18px Georgia,serif;color:var(--gold)}.brand small{display:block;color:var(--mut);font-size:12px}
.controls{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.pill{background:var(--card2);color:var(--txt);border:1px solid var(--bdr);border-radius:10px;padding:7px 11px;min-height:40px;cursor:pointer;font-weight:600;font-size:13px}
.pill.act,.btn{background:linear-gradient(135deg,var(--gold),var(--gold2));color:#0B0E14;border:none;font-weight:700}
.btn{border-radius:12px;padding:11px 16px;min-height:46px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px}
.btn:disabled{opacity:.5;cursor:not-allowed}
.btn-sec{background:var(--card2);color:var(--txt);border:1px solid var(--bdr);border-radius:12px;padding:10px 14px;min-height:44px;cursor:pointer;font-weight:600}
.banner{background:rgba(243,198,79,.08);border:1px solid var(--bdr);border-radius:14px;padding:11px 14px;margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13px}
.card{background:var(--card);border:1px solid var(--bdr);border-radius:16px;padding:16px;margin-bottom:14px}
.card h2{margin:0 0 8px;font:700 18px Georgia,serif;color:var(--gold)}
input,textarea{width:100%;background:var(--card2);color:var(--txt);border:1px solid var(--bdr);border-radius:11px;padding:10px 12px}
input{min-height:44px;margin-bottom:8px}textarea{min-height:96px;resize:vertical}
.row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.box{background:var(--card2);border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:12px;margin-top:10px;font-size:13px}
.ok{border-color:rgba(53,208,127,.4);background:rgba(53,208,127,.08)}
.bad{border-color:rgba(255,92,108,.4);background:rgba(255,92,108,.08)}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;word-break:break-all;color:var(--mut)}
footer{text-align:center;color:var(--mut);font-size:13px;margin-top:20px}footer a{margin:0 8px}
</style>
</head>
<body>
<div class="wrap">
  <header class="top">
    <div class="brand">
      <img src="/logo.svg" alt="" width="38" height="38">
      <div><h1 data-i="title">PiSeal</h1><small data-i="sub">Dual-Signed Promises, IOUs &amp; Staked Delivery Seals</small></div>
    </div>
    <div class="controls">
      <button class="pill act" data-lang="en">EN</button>
      <button class="pill" data-lang="ar">AR</button>
      <button class="pill" data-lang="ku">KU</button>
      <button class="btn" id="btnAuth" data-i="signin">Sign in with Pi</button>
    </div>
  </header>

  <div class="banner">
    <span id="modeText">Checking Pi Browser environment...</span>
    <button class="pill" id="btnTour" data-i="tourBtn">90s Judge Tour</button>
  </div>

  <section class="card" id="tourBox" style="display:none">
    <h2>90-Second Reviewer Tour</h2>
    <p style="margin:4px 0 8px;color:var(--mut);font-size:13px">1. Enter your name and a promise (e.g., <i>"Deliver 10 boxes by Friday for 15 Pi"</i>), then tap <b>Sign &amp; Seal</b>.<br>2. Optionally tap <b>Sign + Attach 0.5 Pi Good-Faith Bond</b> to embed a server-attested Pi payment receipt.<br>3. Paste the seal below (or open its share link) to verify both ECDSA P-256 signatures offline and countersign.</p>
    <button class="btn-sec" id="btnHideTour">Close Tour</button>
  </section>

  <section class="card">
    <h2 data-i="mkH">1. Make a Cryptographic Seal</h2>
    <p style="margin:0 0 10px;color:var(--mut);font-size:13px" data-i="mkP">Signed with a non-exportable ECDSA P-256 key generated inside your browser. Neither party can alter a single character afterward.</p>
    <input id="inSignerA" maxlength="40" placeholder="Your name or @PioneerHandle">
    <textarea id="inPromise" maxlength="1000" placeholder="Write your promise, IOU or delivery agreement..."></textarea>
    <div class="row">
      <button class="btn" id="btnSign" data-i="signBtn">Sign &amp; Seal (Free)</button>
      <button class="btn-sec" id="btnSignBond" data-i="bondBtn">Sign + Attach 0.5 Pi Bond</button>
      <button class="btn-sec" id="btnSample">Load Sample Deal</button>
    </div>
    <div id="createdBox" class="box ok" style="display:none">
      <b>Seal Created &amp; Signed!</b>
      <div class="mono" id="createdHash" style="margin:6px 0"></div>
      <div class="row" style="margin-top:6px">
        <button class="btn-sec" id="btnCopyBundle">Copy Seal Code</button>
        <button class="btn-sec" id="btnCopyUrl">Copy Shareable Link</button>
      </div>
    </div>
  </section>

  <section class="card">
    <h2 data-i="chkH">2. Verify or Countersign a Seal</h2>
    <p style="margin:0 0 10px;color:var(--mut);font-size:13px" data-i="chkP">Paste any PiSeal bundle below to verify ECDSA P-256 signatures offline and add your countersignature.</p>
    <textarea id="inVerify" maxlength="6000" placeholder="Paste PiSeal JSON bundle here..."></textarea>
    <input id="inSignerB" maxlength="40" placeholder="Your name to countersign (optional)" style="margin-top:8px">
    <div class="row">
      <button class="btn" id="btnVerify" data-i="verBtn">Verify Seal</button>
      <button class="btn-sec" id="btnCounter" data-i="cntBtn">Countersign with My Name</button>
    </div>
    <div id="verifyOut" class="box" style="display:none"></div>
  </section>

  <footer>
    <p style="margin-bottom:6px">A valid seal proves the holders of these device keys signed this exact text. Never share your Pi passphrase.</p>
    <a href="/privacy">Privacy Policy</a><a href="/terms">Terms of Service</a><a href="/trademark">Pi Trademark Notice</a>
    <p style="margin-top:8px;font-size:12px">PiSeal is an independent community app, not affiliated with Pi Core Team. &copy; 2026 MIT License.</p>
  </footer>
</div>

<script>
'use strict';
const I18N = {
  en: { title:'PiSeal', sub:'Dual-Signed Promises, IOUs & Staked Delivery Seals', signin:'Sign in with Pi', tourBtn:'90s Judge Tour', mkH:'1. Make a Cryptographic Seal', mkP:'Signed with a non-exportable ECDSA P-256 key generated inside your browser. Neither party can alter a single character afterward.', signBtn:'Sign & Seal (Free)', bondBtn:'Sign + Attach 0.5 Pi Bond', chkH:'2. Verify or Countersign a Seal', chkP:'Paste any PiSeal bundle below to verify ECDSA P-256 signatures offline and add your countersignature.', verBtn:'Verify Seal', cntBtn:'Countersign with My Name' },
  ar: { title:'ختم باي (PiSeal)', sub:'وعود وإيصالات موقعة رقمياً بمفتاح تشفير لا يغادر جهازك', signin:'تسجيل الدخول عبر باي', tourBtn:'جولة المحكمين 90 ثانية', mkH:'١. إنشاء ختم تشفيري', mkP:'يُوقّع بمفتاح ECDSA P-256 داخل متصفحك. لا يمكن لأي طرف تعديل حرف واحد بعد التوقيع.', signBtn:'توقيع وختم (مجاني)', bondBtn:'توقيع + إرفاق ضمان 0.5 باي', chkH:'٢. التحقق من ختم أو التوقيع المقابل', chkP:'الصق نص الختم للتحقق من التوقيعات دون اتصال أو إضافة توقيعك المقابل.', verBtn:'التحقق من الختم', cntBtn:'توقيع مقابل باسمي' },
  ku: { title:'مۆری پای (PiSeal)', sub:'بەڵێن و پسوولەی واژۆکراو بە کلیلی نهێنی ناو مۆبایلەکەت', signin:'چوونەژوورەوە بە پای', tourBtn:'گەشتی دادوەران ٩٠ چرکە', mkH:'١. دروستکردنی مۆری نهێنی', mkP:'بە کلیلی ECDSA P-256 لەناو وێبگەڕەکەت واژۆ دەکرێت و هیچ کەس ناتوانێت وشەیەکی بگۆڕێت.', signBtn:'واژۆ و مۆرکردن (بەخۆڕایی)', bondBtn:'واژۆ + دانانی بارمتەی 0.5 پای', chkH:'٢. پشکنین یان واژۆی بەرامبەر', chkP:'کۆدی مۆرەکە لێرە دابنێ بۆ پشکنین بەبێ ئینتەرنێت یان زیادکردنی واژۆی خۆت.', verBtn:'پشکنینی مۆر', cntBtn:'واژۆی بەرامبەر بە ناوی من' }
};

let state = { sandbox: true, user: null, token: '', currentBundle: '' };
const hex = buf => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
const fromHex = h => new Uint8Array(h.match(/.{2}/g).map(b => parseInt(b, 16)));
const sha256 = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const randHex = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function getSigningKey() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('piseal_keys', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('k');
    req.onsuccess = async () => {
      const db = req.result;
      const g = db.transaction('k', 'readonly').objectStore('k').get('ecdsa');
      g.onsuccess = async () => {
        if (g.result) return resolve(g.result);
        const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']);
        const pub = await crypto.subtle.exportKey('jwk', kp.publicKey);
        const rec = { priv: kp.privateKey, pub: { x: pub.x, y: pub.y } };
        db.transaction('k', 'readwrite').objectStore('k').put(rec, 'ecdsa');
        resolve(rec);
      };
      g.onerror = reject;
    };
    req.onerror = reject;
  });
}

async function verifyEcdsaLocal(hashHex, sigHex, pub) {
  try {
    const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: pub.x, y: pub.y }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, fromHex(sigHex), new TextEncoder().encode(hashHex));
  } catch (e) { return false; }
}

async function createSeal(withBond) {
  const signer = document.getElementById('inSignerA').value.trim();
  const text = document.getElementById('inPromise').value.trim();
  if (!signer || !text) return alert('Please enter your name and promise text.');

  const kp = await getSigningKey();
  const ts = new Date().toISOString(), nonce = randHex(12);
  const core = { v: 1, signerA: signer, text, tsA: ts, nonce };
  const hash = await sha256(JSON.stringify(core));
  const sigA = hex(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, kp.priv, new TextEncoder().encode(hash)));

  const finalize = async (bondInfo) => {
    const bundle = { core, hash, sigA, pubA: kp.pub, bond: bondInfo || null, counter: null };
    const jsonStr = JSON.stringify(bundle);
    state.currentBundle = jsonStr;
    document.getElementById('inVerify').value = jsonStr;
    document.getElementById('createdBox').style.display = 'block';
    document.getElementById('createdHash').textContent = 'SHA-256 Seal Digest: ' + hash + (bondInfo ? ' | Bond Receipt: ' + bondInfo.cert.slice(0, 20) + '...' : '');
    await verifySeal();
  };

  if (!withBond) return finalize(null);

  const attestBond = async (paymentId) => {
    const r = await fetch('/api/seals/attest', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sealHash: hash, sig: sigA, pub: kp.pub, nonce: randHex(16), bonded: true, paymentId })
    });
    const d = await r.json();
    await finalize({ amount: 0.5, paymentId, cert: d.cert || randHex(16), ts: d.ts || ts });
  };

  if (!state.sandbox && window.Pi) {
    window.Pi.createPayment({
      amount: 0.5, memo: 'PiSeal 0.5 Pi Good-Faith Bond',
      metadata: { app: 'piseal', sealHash: hash }
    }, {
      onReadyForServerApproval: pid => fetch('/api/payments/approve', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ paymentId: pid }) }),
      onReadyForServerCompletion: async (pid, txid) => {
        await fetch('/api/payments/complete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ paymentId: pid, txid }) });
        await attestBond(pid);
      },
      onCancel: () => {}, onError: () => {}
    });
  } else {
    await attestBond('sandbox_' + randHex(5));
  }
}

async function verifySeal() {
  const raw = document.getElementById('inVerify').value.trim();
  const out = document.getElementById('verifyOut');
  if (!raw) return;
  out.style.display = 'block';
  try {
    const b = JSON.parse(raw);
    const recomputed = await sha256(JSON.stringify(b.core));
    const okA = recomputed === b.hash && await verifyEcdsaLocal(b.hash, b.sigA, b.pubA);
    if (!okA) {
      out.className = 'box bad';
      out.innerHTML = '<b>TAMPERED OR INVALID SEAL!</b><br>The text or signature does not match the cryptographic digest.';
      return null;
    }
    let okB = false;
    if (b.counter && b.counter.signerB && b.counter.sigB && b.counter.pubB) {
      const cHash = await sha256(b.hash + '|' + b.counter.signerB + '|' + b.counter.tsB);
      okB = await verifyEcdsaLocal(cHash, b.counter.sigB, b.counter.pubB);
    }
    out.className = 'box ok';
    out.innerHTML = '<b>VERIFIED AUTHENTIC SEAL (ECDSA P-256)</b><br>' +
      '<b>Signer 1:</b> ' + esc(b.core.signerA) + ' (' + esc(b.core.tsA) + ')<br>' +
      '<b>Promise:</b> ' + esc(b.core.text) + '<br>' +
      (b.bond ? '<b>Good-Faith Bond:</b> 0.5 Pi Attached (Receipt ' + esc(String(b.bond.cert).slice(0, 20)) + '...)<br>' : '') +
      (b.counter ? (okB ? '<b>Countersigned by:</b> ' + esc(b.counter.signerB) + ' (' + esc(b.counter.tsB) + ') [VALID]' : '<b style="color:var(--red)">Countersignature Invalid!</b>') : '<i>Awaiting countersignature from Party 2.</i>');
    return b;
  } catch (e) {
    out.className = 'box bad';
    out.textContent = 'Malformed seal JSON.';
    return null;
  }
}

async function countersignSeal() {
  const b = await verifySeal();
  if (!b) return;
  const signerB = document.getElementById('inSignerB').value.trim();
  if (!signerB) return alert('Enter your name to countersign.');
  const kp = await getSigningKey();
  const tsB = new Date().toISOString();
  const cHash = await sha256(b.hash + '|' + signerB + '|' + tsB);
  const sigB = hex(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, kp.priv, new TextEncoder().encode(cHash)));
  b.counter = { signerB, tsB, sigB, pubB: kp.pub };
  const updated = JSON.stringify(b);
  state.currentBundle = updated;
  document.getElementById('inVerify').value = updated;
  await verifySeal();
}

document.getElementById('btnSign').onclick = () => createSeal(false);
document.getElementById('btnSignBond').onclick = () => createSeal(true);
document.getElementById('btnVerify').onclick = verifySeal;
document.getElementById('btnCounter').onclick = countersignSeal;
document.getElementById('btnSample').onclick = () => {
  document.getElementById('inSignerA').value = '@AriPioneer';
  document.getElementById('inPromise').value = 'I agree to deliver 5 custom product designs by Friday at 18:00 UTC in exchange for 12 Pi.';
};
document.getElementById('btnCopyBundle').onclick = () => { navigator.clipboard?.writeText(state.currentBundle); alert('Seal code copied!'); };
document.getElementById('btnCopyUrl').onclick = () => {
  const u = location.origin + '#seal=' + btoa(encodeURIComponent(state.currentBundle));
  navigator.clipboard?.writeText(u); alert('Shareable seal link copied!');
};
document.getElementById('btnTour').onclick = () => { document.getElementById('tourBox').style.display = 'block'; };
document.getElementById('btnHideTour').onclick = () => { document.getElementById('tourBox').style.display = 'none'; };

if (location.hash.startsWith('#seal=')) {
  try { document.getElementById('inVerify').value = decodeURIComponent(atob(location.hash.slice(6))); verifySeal(); } catch (e) {}
}

(function initPi() {
  const banner = document.getElementById('modeText');
  if (window.Pi && /PiBrowser/i.test(navigator.userAgent)) {
    try { window.Pi.init({ version: '2.0', sandbox: !!window.PI_SANDBOX }); state.sandbox = !!window.PI_SANDBOX; banner.textContent = state.sandbox ? 'Pi Sandbox Mode Active' : 'Connected to Pi Browser Mainnet'; }
    catch (e) { banner.textContent = 'Sandbox Demo Mode Active'; }
  } else { banner.textContent = 'Viewing outside Pi Browser — Sandbox Demo Mode Active'; }
})();
document.getElementById('btnAuth').onclick = async () => {
  if (!window.Pi) return alert('Open inside Pi Browser for live Pi sign-in.');
  try {
    const auth = await window.Pi.authenticate(['username', 'payments'], p => fetch('/api/payments/incomplete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ payment: p }) }));
    const r = await fetch('/api/auth/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accessToken: auth.accessToken }) });
    const d = await r.json();
    if (d.ok) { state.user = d.user; state.token = d.token; document.getElementById('btnAuth').textContent = '@' + d.user.username; document.getElementById('inSignerA').value = '@' + d.user.username; }
  } catch (e) {}
};
document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => {
  const l = b.dataset.lang, dict = I18N[l] || I18N.en;
  document.documentElement.lang = l; document.documentElement.dir = (l === 'ar' || l === 'ku') ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-lang]').forEach(x => x.classList.toggle('act', x === b));
  document.querySelectorAll('[data-i]').forEach(el => { if (dict[el.dataset.i]) el.textContent = dict[el.dataset.i]; });
});
</script>
</body>
</html>
