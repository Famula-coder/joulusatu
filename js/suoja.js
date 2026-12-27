// Salasanasuoja. Julkaistulla sivulla sadut, kuvat ja äänet ovat salattuina (.bin).
// Salasanasta johdetaan avain, jolla ne avataan selaimessa. Salasanaa ei ole missään tiedostossa.
// Omalla koneella (ei window.SUOJA_ASETUS) tiedostot luetaan sellaisinaan.

const Suoja = (() => {
  const asetus = window.SUOJA_ASETUS || null;
  const MUISTI = 'joulusatu-avain';
  const TYYPIT = { json: 'application/json', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', m4a: 'audio/mp4' };
  let avain = null;
  let valmista;
  const valmis = new Promise((r) => { valmista = r; });

  const tavut = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const teksti64 = (t) => btoa(String.fromCharCode(...new Uint8Array(t)));

  const pura = (data, k) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, k, data.slice(12));

  async function kelpaako(k) {
    try {
      return new TextDecoder().decode(await pura(tavut(asetus.testi), k)) === 'avain kelpaa';
    } catch {
      return false;
    }
  }

  const tuo = (raaka) => crypto.subtle.importKey('raw', raaka, 'AES-GCM', false, ['decrypt']);

  async function johda(salasana) {
    // Isot ja pienet kirjaimet käyvät, koska puhelin aloittaa usein isolla.
    const aines = await crypto.subtle.importKey('raw', new TextEncoder().encode(salasana.trim().toLowerCase()), 'PBKDF2', false, ['deriveBits']);
    return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: tavut(asetus.suola), iterations: asetus.kierrokset }, aines, 256);
  }

  // Palauttaa tiedoston sisällön vastauksena, tai null jos tiedostoa ei ole.
  // Katkennut yhteys (esim. lukitussa puhelimessa) yritetään uudelleen. Puuttuva tiedosto (404) ei ole virhe.
  async function sitkea(osoite) {
    for (const tauko of [1000, 3000, 6000, 0]) {
      try { return await fetch(osoite); } catch (e) { if (!tauko) throw e; await new Promise((r) => setTimeout(r, tauko)); }
    }
  }

  // Tunnuksella haettu tiedosto (koko sadun ääni) jää laitteelle salattuna, eikä sitä tarvitse hakea uudelleen.
  const LAATIKKO = 'joulusatu-aani';
  async function muistista(osoite) {
    try { return await (await caches.open(LAATIKKO)).match(osoite); } catch { return null; }
  }
  async function muistiin(osoite, vastaus) {
    try { await (await caches.open(LAATIKKO)).put(osoite, vastaus); } catch { /* ei tilaa: haetaan ensi kerralla uudelleen */ }
  }
  async function siivoaMuisti(alku, tunnus) {
    try {
      const l = await caches.open(LAATIKKO);
      for (const r of await l.keys()) if (r.url.includes(alku) && !r.url.endsWith(`?v=${tunnus}`)) await l.delete(r);
    } catch { /* muisti ei käytössä */ }
  }

  async function hae(polku, tunnus = null) {
    await valmis;
    const osoite = asetus ? `${polku}.bin?v=${tunnus || window.VERSIO || ''}` : polku;
    let vastaus = tunnus && asetus ? await muistista(osoite) : null;
    if (!vastaus) {
      vastaus = await sitkea(osoite);
      if (vastaus.ok && tunnus && asetus) await muistiin(osoite, vastaus.clone());
    }
    if (!vastaus.ok) return null;
    if (!asetus) return vastaus;
    const selko = await pura(new Uint8Array(await vastaus.arrayBuffer()), avain);
    return new Response(selko, { headers: { 'Content-Type': TYYPIT[polku.split('.').pop().toLowerCase()] || 'application/octet-stream' } });
  }

  // Osoite, jonka voi antaa kuvalle tai äänelle.
  async function osoite(polku) {
    if (!asetus) return polku;
    const vastaus = await hae(polku);
    return vastaus ? URL.createObjectURL(await vastaus.blob()) : null;
  }

  function naytaRuutu() {
    const ruutu = document.createElement('div');
    ruutu.className = 'salaruutu';
    ruutu.innerHTML = `
      <form class="salalomake">
        <h2>Kivijärven jouluseimi</h2>
        <label for="salasana">Kirjoita salasana</label>
        <input id="salasana" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" required>
        <button class="nappi" type="submit">Avaa kalenteri</button>
        <p class="salavirhe" role="alert"></p>
      </form>`;
    document.body.appendChild(ruutu);
    const lomake = ruutu.querySelector('form');
    const kentta = ruutu.querySelector('input');
    const virhe = ruutu.querySelector('.salavirhe');
    lomake.addEventListener('submit', async (e) => {
      e.preventDefault();
      virhe.textContent = 'Hetkinen…';
      const raaka = await johda(kentta.value);
      const k = await tuo(raaka);
      if (!(await kelpaako(k))) {
        virhe.textContent = 'Salasana ei ollut oikea. Kokeile uudelleen.';
        kentta.select();
        return;
      }
      avain = k;
      try { localStorage.setItem(MUISTI, teksti64(raaka)); } catch { /* muisti ei käytössä */ }
      ruutu.remove();
      valmista();
    });
  }

  async function kaynnista() {
    if (!asetus) { valmista(); return; }
    let talletettu = null;
    try { talletettu = localStorage.getItem(MUISTI); } catch { /* muisti ei käytössä */ }
    if (talletettu) {
      const k = await tuo(tavut(talletettu));
      if (await kelpaako(k)) { avain = k; valmista(); return; }
    }
    naytaRuutu();
  }

  kaynnista();
  return { paalla: !!asetus, valmis, hae, osoite, siivoaMuisti };
})();
