// "Kuuntele koko satu" – luukut 1–24 peräkkäin yhtenä tarinana.
// Näkyy jouluaattona, kun luukku 24 on avattu. Ladataan js/app.js:n jälkeen,
// jonka toimintoja (ajat, nykyinen, soiva, naytaSivu, asetaNapit…) tämä käyttää. Koneääntä ei käytetä.

const KokoSatu = (() => {
  const VIIMEINEN = 24;
  const MUISTIPAIKKA = 'joulusatu-koko-' + VUOSI;
  let koko = null;        // { luukku, aani } kun koko satu on auki
  let vuoro = 0;          // kasvaa joka siirtymällä: myöhässä valmistunut lataus hylätään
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

  // ---------- Lataus ----------
  // Puhelin voi katkaista haun, kun näyttö on lukittu: yritetään uudelleen pienen tauon jälkeen.
  const odota = (ms) => new Promise((r) => setTimeout(r, ms));
  async function sitkeasti(tehtava) {
    for (const tauko of [1000, 3000, 6000, 10000, 0]) {
      try { return await tehtava(); } catch (e) { if (!tauko) throw e; await odota(tauko); }
    }
  }
  async function haeLuukku(n) {
    const [satu, kuvat, aani] = await Promise.all([
      sitkeasti(() => Suoja.hae(`sadut/${kaksi(n)}.json`).then((v) => (v ? v.json() : null))),
      sitkeasti(() => Sadunkuvat.haeKuvat(n)),
      sitkeasti(() => Suoja.hae(`aani/Luukku${n}.m4a`).then((v) => (v ? v.blob() : null))),
    ]);
    if (!satu) throw new Error(`Luukun ${n} satua ei löytynyt`);
    return {
      otsikko: satu.otsikko,
      sivut: satu.kohtaukset.map((k, i) => ({ kuva: kuvat[i] || null, kappaleet: k.kappaleet })),
      aani: aani ? URL.createObjectURL(aani) : null,
    };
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
        if (v.aani) URL.revokeObjectURL(v.aani);
        for (const s of v.sivut) if (s.kuva && s.kuva.src.startsWith('blob:')) URL.revokeObjectURL(s.kuva.src);
      }).catch(() => {});
    }
  }

  // ---------- Soitto ----------
  // Sama ääni-elementti soi koko ajan, ja seuraava luukku on ladattu valmiiksi.
  // Näin vaihto tapahtuu heti, mikä auttaa myös, kun puhelimen näyttö on lukittu.
  function luoAani() {
    const a = new Audio();
    let tallennettu = 0;
    const oikea = () => koko && koko.aani === a && nykyinen && nykyinen.aani === a && a.dataset.luukku === String(koko.luukku);
    for (const e of ['play', 'pause', 'ended']) a.addEventListener(e, paivitaKuuntele);
    a.addEventListener('playing', () => { if (a.dataset.luukku) soitettava = null; });
    a.addEventListener('timeupdate', () => {
      if (!oikea()) return;
      seuraaAanta(a);
      if (Math.abs(a.currentTime - tallennettu) >= 3) { tallennettu = a.currentTime; muista(koko.luukku, tallennettu); }
    });
    a.addEventListener('pause', () => { if (oikea() && !a.ended) muista(koko.luukku, a.currentTime); });
    a.addEventListener('ended', () => {
      if (!oikea()) return;
      if (koko.luukku < VIIMEINEN) siirry(koko.luukku + 1);
      else { unohda(); naytaSivu(nykyinen.sivut.length - 1); }
    });
    a.addEventListener('error', () => { if (oikea()) ilmanAanta(); });
    return a;
  }

  function ilmanAanta() {
    soiva = null;
    $('kuuntele').hidden = true;
    $('koko-huomio').textContent = 'Tämän luukun ääni puuttuu vielä. Voit lukea sen itse.';
  }

  function siirry(n, aika = 0) {
    const oma = ++vuoro;
    koko.luukku = n;
    muista(n, aika);
    $('koko-kohta').textContent = `Luukku ${n} / ${VIIMEINEN}`;
    $('koko-huomio').textContent = '';
    const t = lataa(n);
    if (t.valmis) { nayta(n, t.valmis, aika); return; }
    // Odotuksen ajan soi hiljaisuus, jotta lukittu puhelin antaa äänen jatkua, kun luukku on ladattu.
    hiljaa();
    nykyinen = null;
    $('satu-otsikko').hidden = false;
    $('satu-otsikko').textContent = `Luukku ${n}`;
    $('kuva').replaceChildren();
    naytaTeksti(['Hetkinen, satu avautuu…']);
    $('sivu').textContent = '';
    asetaNapit([]);
    t.lupaus.then((v) => { if (koko && oma === vuoro) nayta(n, v, aika); }).catch(() => {
      if (!koko || oma !== vuoro) return;
      naytaTeksti(['Satua ei saatu vielä haettua. Yritetään uudelleen hetken päästä…']);
      asetaNapit([{ teksti: 'Yritä nyt', toiminto: () => siirry(n, aika) }]);
      uusiYritys = () => { if (koko && oma === vuoro) siirry(n, aika); };
      setTimeout(() => uusiYritys && uusiYritys(), 15000);
    });
  }
  let uusiYritys = null;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && uusiYritys) uusiYritys();
  });

  // Sekunnin hiljaisuus, joka soi silmukassa odotuksen ajan (pelkkä yhden näytteen ääni ei kelpaa kaikille puhelimille).
  const HILJAINEN = (() => {
    const n = 8000, b = new ArrayBuffer(44 + n), d = new DataView(b);
    const k = (o, t) => [...t].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
    k(0, 'RIFF'); d.setUint32(4, 36 + n, true); k(8, 'WAVE'); k(12, 'fmt ');
    d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
    d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true);
    k(36, 'data'); d.setUint32(40, n, true); new Uint8Array(b, 44).fill(128);
    return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  })();
  function hiljaa() {
    const a = koko.aani;
    delete a.dataset.luukku;
    a.loop = true;
    if (a.src !== HILJAINEN) a.src = HILJAINEN;
    soita(a);
  }

  // Ääni käynnistetään sitkeästi: jos puhelin ei heti anna soittaa, yritetään uudelleen,
  // kun ääni on latautunut, hetken päästä, kun näyttö avataan tai kun ruutua kosketetaan.
  let soitettava = null;
  function soita(a) {
    soitettava = a;
    let kerta = 0;
    const yrita = () => {
      if (soitettava !== a || !koko || koko.aani !== a || !a.paused) return;
      a.play().catch(() => { if (++kerta <= 8) setTimeout(yrita, 500 * kerta); });
    };
    a.addEventListener('canplay', yrita, { once: true });
    a.play().then(paivitaKuuntele, () => { paivitaKuuntele(); setTimeout(yrita, 300); });
  }
  const yritaHeti = () => { if (soitettava && koko && soitettava.paused) soitettava.play().catch(() => {}); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') yritaHeti(); });
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#kuuntele')) yritaHeti(); }, true);
  $('kuuntele').addEventListener('click', () => { soitettava = null; }, true); // oma tauko-painallus pysyy taukona

  // Seuraava luukku ladataan valmiiksi. Jos haku ei onnistu, yritetään uudelleen, kunnes onnistuu.
  function esilataa(n, sitten = null) {
    const oma = vuoro;
    lataa(n).lupaus.then(() => { if (sitten && koko && oma === vuoro) esilataa(sitten); },
      () => setTimeout(() => { if (koko && oma === vuoro) esilataa(n, sitten); }, 20000));
  }

  function nayta(n, v, aika) {
    uusiYritys = null;
    const a = koko.aani;
    a.loop = false;
    const kohdat = ajat[n];
    const alkusivu = v.aani && kohdat && kohdat.length === v.sivut.length ? sivuKohdassa(kohdat, aika) : 0;
    nykyinen = { luukku: n, sivut: v.sivut, aani: a, sivu: alkusivu, aanisivu: alkusivu };
    $('satu-otsikko').textContent = `${n}. ${v.otsikko}`;
    if (v.aani) {
      soiva = a;
      a.dataset.luukku = n;
      a.src = v.aani;
      if (aika > 0) a.currentTime = aika;
      $('kuuntele').hidden = false;
      soita(a);
    } else {
      a.pause();
      delete a.dataset.luukku;
      ilmanAanta();
    }
    naytaSivu(alkusivu);
    naytaNimi(n, v.otsikko);
    lukitusnaytto(n, v.otsikko);
    siivoa(n, n + 1, n + 2);
    if (n < VIIMEINEN) esilataa(n + 1, n + 2 <= VIIMEINEN ? n + 2 : null);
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
    navigator.mediaSession.setActionHandler('pause', () => { if (koko) { soitettava = null; koko.aani.pause(); } });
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
    if (!koko) {
      lopetaAani();
      koko = { luukku: n, aani: luoAani() };
      $('satu').hidden = false;
      $('koko-palkki').hidden = false;
      document.body.style.overflow = 'hidden';
    }
    // Hetken hiljaisuus napautuksen aikana saa puhelimen sallimaan toiston, vaikka lataus kestäisi.
    if (!lataa(n).valmis) hiljaa();
    else { koko.aani.src = HILJAINEN; koko.aani.play().catch(() => {}); } // napautus avaa äänen käyttöön
    siirry(n, aika);
  }

  function lopeta() {
    vuoro++;
    uusiYritys = null;
    soitettava = null;
    koko = null;
    nykyinen = null;
    siivoa();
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
      <p id="koko-kesto">Kaikki 24 luukkua peräkkäin, noin 2 ja puoli tuntia. Voit lopettaa milloin vain ja jatkaa samasta kohdasta.</p>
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
    if (koko && soiva && nykyinen && !soiva.ended) muista(koko.luukku, soiva.currentTime);
  });
  paivitaNappi();
  return {};
})();
