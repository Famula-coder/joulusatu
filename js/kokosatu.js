// "Kuuntele koko satu" – luukut 1–24 peräkkäin yhtenä tarinana.
// Näkyy jouluaattona, kun luukku 24 on avattu. Ladataan js/app.js:n jälkeen,
// jonka toimintoja (ajat, nykyinen, soiva, naytaSivu, asetaNapit…) tämä käyttää. Koneääntä ei käytetä.

const KokoSatu = (() => {
  const VIIMEINEN = 24;
  const MUISTIPAIKKA = 'joulusatu-koko-' + VUOSI;
  let koko = null;        // { luukku, aani, valmis, alku } kun koko satu on auki; valmis = ääni on haettu
  let vuoro = 0;          // kasvaa joka luukun vaihtuessa: myöhässä valmistunut lataus hylätään
  const ladatut = new Map(); // luukku → { lupaus, valmis }

  // ---------- Kuuntelukohta ----------
  function lueKohta() {
    try {
      const k = JSON.parse(localStorage.getItem(MUISTIPAIKKA));
      return k && k.luukku >= 1 && k.luukku <= VIIMEINEN ? k : null;
    } catch { return null; }
  }
  function muista(luukku, aika) {
    try { localStorage.setItem(MUISTIPAIKKA, JSON.stringify({ luukku, aika: Math.floor(aika) })); } catch { /* muisti ei käytössä */ }
  }
  function unohda() {
    try { localStorage.removeItem(MUISTIPAIKKA); } catch { /* muisti ei käytössä */ }
  }

  // ---------- Luukun teksti ja kuvat ----------
  // Ääni ei odota näitä: jos haku viipyy, satu soi silti eteenpäin.
  async function haeLuukku(n) {
    const [satu, kuvat] = await Promise.all([
      Suoja.hae(`sadut/${kaksi(n)}.json`).then((v) => (v ? v.json() : null)),
      Sadunkuvat.haeKuvat(n),
    ]);
    if (!satu) throw new Error(`Luukun ${n} satua ei löytynyt`);
    return { otsikko: satu.otsikko, sivut: satu.kohtaukset.map((k, i) => ({ kuva: kuvat[i] || null, kappaleet: k.kappaleet })) };
  }
  function lataa(n) {
    if (!ladatut.has(n)) {
      const t = { valmis: null };
      t.lupaus = haeLuukku(n).then((v) => { t.valmis = v; return v; });
      t.lupaus.catch(() => { if (ladatut.get(n) === t) ladatut.delete(n); }); // uusi yritys sallitaan
      ladatut.set(n, t);
    }
    return ladatut.get(n);
  }
  // Muistissa pidetään vain soiva ja seuraava luukku, ettei puhelimen muisti täyty.
  function siivoa(...sailyta) {
    for (const [n, t] of ladatut) {
      if (sailyta.includes(n)) continue;
      ladatut.delete(n);
      t.lupaus.then((v) => {
        for (const s of v.sivut) if (s.kuva && s.kuva.src.startsWith('blob:')) URL.revokeObjectURL(s.kuva.src);
      }).catch(() => {});
    }
  }

  // ---------- Koko sadun ääni ----------
  // Kaikki luukut ovat yhtenä yhtenäisenä äänenä (tyokalut/tee_kokosatu.py). Nukkuva puhelin tai tabletti
  // pysäyttää sivun ohjelman eikä siksi aloita uutta ääntä, mutta jo soiva ääni soi loppuun asti.
  // Ääni haetaan kokonaan ennen kuin satu alkaa, joten kesken kuuntelun ei tarvita nettiä eikä ohjelmaa.
  const odota = (ms) => new Promise((r) => setTimeout(r, ms));
  let tiedot = null;      // aani/koko.json: luukkujen alkukohdat
  let osoite = null;      // valmiin äänen osoite
  let haku = null;
  let edistyminen = 0;
  async function haePala(polku, tunnus) {
    for (;;) {
      try {
        const v = await Promise.race([
          Suoja.hae(polku, tunnus).then((x) => (x ? x.blob() : null)),
          odota(60000).then(() => { throw new Error('haku kesti liian kauan'); }),
        ]);
        if (v) return v;
      } catch { /* yritetään uudelleen */ }
      await odota(3000);
    }
  }
  function haeAani() {
    if (haku) return haku;
    haku = (async () => {
      tiedot = JSON.parse(await (await haePala('aani/koko.json')).text());
      const palat = new Array(tiedot.paloja);
      let seuraava = 0;
      let valmiita = 0;
      const hakija = async () => {
        while (seuraava < palat.length) {
          const i = seuraava++;
          palat[i] = await haePala(`aani/koko-${kaksi(i + 1)}.m4a`, tiedot.tunnus);
          edistyminen = ++valmiita / palat.length;
          naytaEdistyminen();
        }
      };
      await Promise.all([hakija(), hakija(), hakija()]);
      Suoja.siivoaMuisti('aani/koko-', tiedot.tunnus);
      osoite = URL.createObjectURL(new Blob(palat, { type: 'audio/mp4' }));
    })();
    return haku;
  }
  function naytaEdistyminen() {
    if (!koko || koko.valmis) return;
    $('koko-huomio').textContent = `Haetaan koko satua: ${Math.round(edistyminen * 100)} %. Pidä näyttö auki, kunnes satu alkaa. Sen jälkeen näyttö saa sammua.`;
  }

  // Näyttö pidetään päällä vain haun ajan.
  let valvoja = null;
  async function valvo() {
    try {
      const v = await navigator.wakeLock.request('screen');
      if (koko && !koko.valmis) valvoja = v; else v.release();
    } catch { /* ei tuettu */ }
  }
  function saaNukkua() { if (valvoja) { valvoja.release().catch(() => {}); valvoja = null; } }

  function luukkuKohdassa(t) {
    let n = 1;
    while (n < VIIMEINEN && t + 0.1 >= tiedot.alut[n]) n++; // kelaus voi osua hiukan alkukohdan eteen
    return n;
  }
  // app.js laskee sivut luukun alusta. Tämä näyttää sille soivan luukun omana äänenään.
  function luukunAani(n) {
    const a = koko.aani;
    const alku = tiedot.alut[n - 1];
    return {
      get currentTime() { return Math.max(0, a.currentTime - alku); },
      set currentTime(t) { a.currentTime = alku + t; muista(n, t); },
      get paused() { return a.paused; },
      play: () => a.play(),
      pause: () => a.pause(),
      seekable: { length: 1, end: () => Infinity },
    };
  }

  function luoAani() {
    const a = new Audio();
    let tallennettu = -10;
    const oikea = () => koko && koko.aani === a && koko.valmis;
    const seuraa = () => {
      if (!oikea()) return;
      const n = luukkuKohdassa(a.currentTime);
      if (n !== koko.luukku) nayta(n);
      else if (nykyinen) seuraaAanta(soiva);
      if (Math.abs(a.currentTime - tallennettu) >= 3) {
        tallennettu = a.currentTime;
        muista(n, a.currentTime - tiedot.alut[n - 1]);
      }
    };
    for (const e of ['play', 'playing', 'pause', 'ended']) a.addEventListener(e, paivitaKuuntele);
    a.addEventListener('timeupdate', seuraa);
    a.addEventListener('playing', () => { if (oikea()) $('koko-huomio').textContent = ''; });
    // Kun laite herää, näytetään heti se luukku ja sivu, jota ääni on lukemassa.
    koko.heraa = () => { if (document.visibilityState === 'visible') { seuraa(); if (!koko.valmis) valvo(); } };
    document.addEventListener('visibilitychange', koko.heraa);
    a.addEventListener('ended', () => {
      if (!oikea()) return;
      if (koko.luukku !== VIIMEINEN) nayta(VIIMEINEN);
      unohda();
      if (nykyinen) naytaSivu(nykyinen.sivut.length - 1);
    });
    return a;
  }

  // Sekunnin hiljaisuus soi silmukassa haun ajan: napautus antaa luvan samalle ääni-elementille.
  const HILJAINEN = (() => {
    const n = 8000, b = new ArrayBuffer(44 + n), d = new DataView(b);
    const k = (o, t) => [...t].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
    k(0, 'RIFF'); d.setUint32(4, 36 + n, true); k(8, 'WAVE'); k(12, 'fmt ');
    d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
    d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true);
    k(36, 'data'); d.setUint32(40, n, true); new Uint8Array(b, 44).fill(128);
    return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  })();

  function kaynnista() {
    koko.aani.play().catch(() => {
      if (koko && koko.aani.paused) $('koko-huomio').textContent = 'Satu on valmis. Paina Kuuntele, niin se alkaa.';
    });
  }

  // Siirtyy luukkuun. Ääntä vain kelataan: se ei vaihdu eikä lopu.
  function siirry(n, aika = 0) {
    muista(n, aika);
    if (!koko.valmis) { koko.alku = aika; nayta(n); return; }
    koko.aani.currentTime = tiedot.alut[n - 1] + aika;
    nayta(n, aika);
    if (koko.aani.paused) kaynnista();
  }

  function nayta(n, aika = 0) {
    const oma = ++vuoro;
    const oikea = () => koko && oma === vuoro;
    koko.luukku = n;
    nykyinen = null;
    $('koko-kohta').textContent = `Luukku ${n} / ${VIIMEINEN}`;
    if (koko.valmis) { soiva = luukunAani(n); $('kuuntele').hidden = false; paivitaKuuntele(); }
    const nayttaa = (v) => {
      const kohdat = ajat[n];
      const nyt = koko.valmis ? Math.max(aika, soiva.currentTime) : koko.alku;
      const sivu = kohdat && kohdat.length === v.sivut.length ? sivuKohdassa(kohdat, nyt) : 0;
      nykyinen = { luukku: n, sivut: v.sivut, aani: soiva || { currentTime: 0, seekable: { length: 0 } }, sivu, aanisivu: sivu };
      $('satu-otsikko').textContent = `${n}. ${v.otsikko}`;
      naytaSivu(sivu);
      if (koko.valmis && nyt < 5) naytaNimi(n, v.otsikko);
      lukitusnaytto(n, v.otsikko);
      siivoa(n, n + 1);
      if (n < VIIMEINEN) lataa(n + 1).lupaus.catch(() => {});
    };
    const yrita = () => {
      if (!oikea()) return;
      const t = lataa(n);
      if (t.valmis) { nayttaa(t.valmis); return; }
      t.lupaus.then((v) => { if (oikea()) nayttaa(v); }, () => setTimeout(yrita, 5000));
    };
    if (!lataa(n).valmis) {
      $('satu-otsikko').hidden = false;
      $('satu-otsikko').textContent = `Luukku ${n}`;
      $('kuva').replaceChildren();
      naytaTeksti(['Hetkinen, satu avautuu…']);
      $('sivu').textContent = '';
      asetaNapit([]);
    }
    yrita();
  }

  // Puhelimen lukitusnäytön nimi ja painikkeet.
  function lukitusnaytto(n, otsikko) {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: `${n}. ${otsikko}`, artist: 'Mummulan joulukalenteri', album: 'Kivijärven jouluseimi',
      artwork: [{ src: 'kuvake/kuvake-512.png', sizes: '512x512', type: 'image/png' }],
    });
    navigator.mediaSession.setActionHandler('previoustrack', n > 1 ? () => siirry(n - 1) : null);
    navigator.mediaSession.setActionHandler('nexttrack', n < VIIMEINEN ? () => siirry(n + 1) : null);
    navigator.mediaSession.setActionHandler('play', () => { if (koko) koko.aani.play().catch(() => {}); });
    navigator.mediaSession.setActionHandler('pause', () => { if (koko) koko.aani.pause(); });
  }

  // ---------- Näkymä ----------
  let nimiAjastin = null;
  function naytaNimi(n, otsikko) {
    const k = $('koko-nimi');
    k.querySelector('small').textContent = `Luukku ${n}`;
    k.querySelector('strong').textContent = otsikko;
    k.classList.add('nakyy');
    clearTimeout(nimiAjastin);
    nimiAjastin = setTimeout(() => k.classList.remove('nakyy'), 2800);
  }

  function aloita(n, aika = 0) {
    $('koko-valinta').close();
    if (koko) { siirry(n, aika); return; }
    lopetaAani();
    const oma = koko = { luukku: n, aani: null, valmis: false, alku: aika };
    const a = oma.aani = luoAani();
    $('satu').hidden = false;
    $('kuuntele').hidden = true;
    $('koko-palkki').hidden = false;
    document.body.style.overflow = 'hidden';
    a.loop = true;
    a.src = HILJAINEN;
    a.play().catch(() => {});
    siirry(n, aika);
    naytaEdistyminen();
    valvo();
    haeAani().then(() => {
      if (koko !== oma) return;
      a.loop = false;
      a.src = osoite;
      a.addEventListener('loadedmetadata', () => {
        if (koko !== oma) return;
        a.currentTime = tiedot.alut[oma.luukku - 1] + oma.alku; // iPhone hyväksyy kohdan vasta tässä
        oma.valmis = true;
        $('koko-huomio').textContent = '';
        saaNukkua();
        nayta(oma.luukku, oma.alku);
      }, { once: true });
      kaynnista();
    });
  }

  function lopeta() {
    vuoro++;
    document.removeEventListener('visibilitychange', koko.heraa);
    koko.aani.pause();
    koko.aani.removeAttribute('src');
    koko.aani.load();
    soiva = null;
    koko = null;
    nykyinen = null;
    saaNukkua();
    siivoa();
    $('koko-huomio').textContent = '';
    $('koko-palkki').hidden = true;
    clearTimeout(nimiAjastin);
    $('koko-nimi').classList.remove('nakyy');
    if ($('koko-valinta').open) $('koko-valinta').close();
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = null;
      for (const t of ['previoustrack', 'nexttrack', 'play', 'pause']) navigator.mediaSession.setActionHandler(t, null);
    }
  }

  function avaaValinta() {
    const kohta = koko ? null : lueKohta();
    const jatka = $('koko-jatka');
    jatka.hidden = !kohta;
    if (kohta) {
      jatka.textContent = `Jatka luukusta ${kohta.luukku}`;
      jatka.onclick = () => aloita(kohta.luukku, kohta.aika || 0);
    }
    $('koko-alusta').hidden = !!koko;
    $('koko-alusta').classList.toggle('toinen', !!kohta);
    $('koko-kesto').hidden = !!koko;
    for (const b of $('koko-luukut').children) {
      if (koko && Number(b.textContent) === koko.luukku) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    }
    $('koko-valinta').showModal();
    if (!koko) lataa(kohta ? kohta.luukku : 1).lupaus.catch(() => {}); // valmiiksi, niin ääni alkaa heti
  }

  // Näkyvissä jouluaatosta alkaen, kun luukku 24 on avattu. Esikatselussa aina.
  const saaNakya = () => ESIKATSELU || (avoinnaAsti() >= VIIMEINEN && lueAvatut().includes(VIIMEINEN));
  const paivitaNappi = () => { $('koko-avaa').hidden = !saaNakya(); };

  // ---------- Rakenne ----------
  const NUOTTI = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  document.querySelector('.kansi').insertAdjacentHTML('beforebegin',
    `<button id="koko-avaa" class="koko-avaa" type="button" hidden>${NUOTTI}<span>Kuuntele koko satu</span></button>`);
  document.querySelector('.satu-yla').insertAdjacentHTML('afterend', `
    <div id="koko-palkki" class="koko-palkki" hidden>
      <span id="koko-kohta"></span>
      <button id="koko-vaihda" type="button">Valitse luukku</button>
      <p id="koko-huomio" role="status"></p>
    </div>`);
  document.body.insertAdjacentHTML('beforeend', `
    <div id="koko-nimi" class="koko-nimi" aria-hidden="true"><p><small></small><strong></strong></p></div>
    <dialog id="koko-valinta" class="koko-valinta" aria-labelledby="koko-otsikko">
      <h2 id="koko-otsikko">Koko satu</h2>
      <p id="koko-kesto">Kaikki 24 luukkua peräkkäin, noin 2 ja puoli tuntia. Voit lopettaa milloin vain ja jatkaa samasta kohdasta. Ensimmäisellä kerralla satu haetaan laitteelle (56 Mt), mieluiten wifissä.</p>
      <button id="koko-jatka" class="nappi" type="button" hidden></button>
      <button id="koko-alusta" class="nappi" type="button">Aloita alusta</button>
      <h3>Valitse luukku</h3>
      <div id="koko-luukut" class="koko-luukut"></div>
      <button id="koko-sulje" class="pikkunappi" type="button">Sulje</button>
    </dialog>`);
  for (let n = 1; n <= VIIMEINEN; n++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = n;
    b.setAttribute('aria-label', `Luukku ${n}`);
    b.addEventListener('click', () => aloita(n));
    $('koko-luukut').appendChild(b);
  }
  $('koko-avaa').addEventListener('click', avaaValinta);
  $('koko-vaihda').addEventListener('click', avaaValinta);
  $('koko-alusta').addEventListener('click', () => aloita(1));
  $('koko-sulje').addEventListener('click', () => $('koko-valinta').close());
  // Esc sulkee vain valikon, ei sen alla olevaa satua.
  $('koko-valinta').addEventListener('keydown', (e) => e.stopPropagation());

  // Luukun viimeiseltä sivulta jatketaan seuraavaan luukkuun.
  const alkuperaisetNapit = asetaNapit;
  window.asetaNapit = (napit) => {
    alkuperaisetNapit(!koko || koko.luukku >= VIIMEINEN ? napit : napit.map((x) => (
      x.toiminto === suljeSatu ? { teksti: 'Seuraava luukku →', toiminto: () => siirry(koko.luukku + 1) } : x)));
  };
  // Satu suljettiin (Kalenteriin-nappi tai Esc).
  new MutationObserver(() => {
    if (!$('satu').hidden) return;
    if (koko) lopeta();
    paivitaNappi();
  }).observe($('satu'), { attributes: true, attributeFilter: ['hidden'] });
  window.addEventListener('pagehide', () => {
    if (koko && koko.valmis && !koko.aani.ended) muista(koko.luukku, soiva.currentTime);
  });
  paivitaNappi();
  return {};
})();
