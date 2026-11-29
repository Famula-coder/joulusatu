// Mummulan joulukalenteri – kalenteri, satunäkymä ja ääneen luku.
// Kannen maalaa js/maalaus.js. Satujen kuvat tulevat kansiosta kuvitus/ (js/sadunkuvat.js).

const VUOSI = 2026;
const ESIKATSELU = new URLSearchParams(location.search).has('esikatselu');
const JARJESTYS = [7, 18, 3, 22, 11, 1, 15, 24, 9, 5, 20, 13, 2, 17, 8, 23, 12, 6, 19, 4, 14, 21, 10, 16];
const MUISTI = 'joulusatu-avatut-' + VUOSI;
// Puhelin pystyasennossa saa oman, korkeamman kannen.
const KORKEA = window.innerWidth < 600 && window.innerHeight > window.innerWidth;
const KUVAKOKO = Maalaus.muoto(KORKEA);

const $ = (id) => document.getElementById(id);
const kaksi = (n) => String(n).padStart(2, '0');

// ---------- Päivämäärä ja muisti ----------

// Suurin luukku, jonka saa avata tänään (Suomen aikaa).
function avoinnaAsti() {
  if (ESIKATSELU) return 24;
  const [v, k, p] = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Helsinki', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date()).split('-').map(Number);
  if (v > VUOSI) return 24;
  if (v < VUOSI || k < 12) return 0;
  return Math.min(p, 24);
}

function lueAvatut() {
  try { return JSON.parse(localStorage.getItem(MUISTI)) || []; } catch { return []; }
}
function merkitseAvatuksi(n) {
  const avatut = lueAvatut();
  if (avatut.includes(n)) return;
  avatut.push(n);
  try { localStorage.setItem(MUISTI, JSON.stringify(avatut)); } catch { /* muisti ei käytössä */ }
}

// ---------- Kalenteri ----------

function piirraKalenteri() {
  const raja = avoinnaAsti();
  const avatut = lueAvatut();
  const kalenteri = $('kalenteri');
  kalenteri.innerHTML = '';
  // Luukut taivaalla ja hangella, jotta mökki jää näkyviin.
  // Puhelimessa 4 saraketta (isot luukut), isommalla näytöllä 6.
  const SARAKKEET = KORKEA ? 4 : 6;
  const RIVIT = KORKEA ? [342, 526, 710, 1286, 1486, 1686] : [232, 392, 972, 1124];
  const arpa = rng(24);
  JARJESTYS.forEach((n, i) => {
    const b = document.createElement('button');
    const sarake = i % SARAKKEET;
    const rivi = Math.floor(i / SARAKKEET);
    const vasen = KORKEA ? sarake * 220 + 36 : sarake * 146 + 25;
    b.style.left = ((vasen + (arpa() - 0.5) * 18) / KANSI.w) * 100 + '%';
    b.style.top = ((RIVIT[rivi] + (arpa() - 0.5) * 18) / KUVAKOKO.korkeus) * 100 + '%';
    b.type = 'button';
    b.className = 'luukku';
    const numero = document.createElement('span');
    numero.textContent = n;
    b.appendChild(numero);
    const lukittu = n > raja;
    if (!lukittu) b.classList.add('auki');
    if (avatut.includes(n)) b.classList.add('avattu');
    else if (n === raja && !ESIKATSELU) b.classList.add('tanaan');
    b.setAttribute('aria-label', `Luukku ${n}${lukittu ? ', aukeaa ' + n + '. joulukuuta' : ''}`);
    b.addEventListener('click', () => {
      if (lukittu) {
        naytaViesti(`Luukku ${n} aukeaa ${n}. joulukuuta. Maltahan vielä!`);
        b.classList.remove('tarise');
        void b.offsetWidth;
        b.classList.add('tarise');
      } else {
        Yllatykset.avaaLuukku(b, n);
        avaaSatu(n); // heti napautuksesta, jotta puhelin sallii äänen
      }
    });
    kalenteri.appendChild(b);
  });
}

let viestiAjastin = null;
function naytaViesti(teksti) {
  $('viesti').textContent = teksti;
  clearTimeout(viestiAjastin);
  viestiAjastin = setTimeout(() => { $('viesti').textContent = ''; }, 5000);
}

// ---------- Ääni ----------

let soiva = null;
// Lyhyt äänetön WAV-tiedosto.
const HILJAISUUS = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';

// Sivujen alkamiskohdat sekunteina luukuittain (tyokalut/ajasta_sivut.py).
let ajat = {};
Suoja.hae('aani/ajat.json').then((v) => (v ? v.json() : {})).then((d) => { ajat = d; }).catch(() => {});

// Millä sivulla ääni on menossa.
function sivuKohdassa(kohdat, sekunti) {
  let i = 0;
  while (i + 1 < kohdat.length && sekunti >= kohdat[i + 1]) i++;
  return i;
}

// Kuva ja teksti vaihtuvat luennan tahdissa.
function seuraaAanta(a) {
  if (soiva !== a || !nykyinen || nykyinen.aani !== a) return;
  const kohdat = ajat[nykyinen.luukku];
  if (!kohdat || kohdat.length !== nykyinen.sivut.length) return;
  const i = sivuKohdassa(kohdat, a.currentTime);
  if (i !== nykyinen.aanisivu) {
    nykyinen.aanisivu = i;
    if (i !== nykyinen.sivu) naytaSivu(i);
  }
}

function paivitaKuuntele() {
  $('kuuntele-teksti').textContent = soiva && !soiva.paused ? 'Tauko' : 'Kuuntele';
}

function lopetaAani() {
  if (soiva) { soiva.pause(); soiva = null; }
  paivitaKuuntele();
}

// Ääneen luettu satu: yksi äänite per luukku, aani/Luukku1.m4a jne.
// Jos äänitettä ei ole, Kuuntele-nappi piilotetaan. Koneääntä ei käytetä.
// Kutsutaan suoraan luukun napautuksesta, jotta puhelin sallii äänen.
function aloitaAani(luukku) {
  lopetaAani();
  const a = new Audio();
  soiva = a;
  $('kuuntele').hidden = true;
  const eiAanta = () => {
    if (soiva === a) { soiva = null; $('kuuntele').hidden = true; }
  };
  for (const e of ['play', 'pause', 'ended']) a.addEventListener(e, paivitaKuuntele);
  a.addEventListener('timeupdate', () => seuraaAanta(a));
  // Salattu ääni puretaan ensin. Hetken hiljaisuus napautuksen aikana saa puhelimen sallimaan toiston.
  if (Suoja.paalla) {
    a.src = HILJAISUUS;
    a.play().catch(() => {});
  }
  Suoja.osoite(`aani/Luukku${luukku}.m4a`).then((osoite) => {
    if (soiva !== a) return;
    if (!osoite) { eiAanta(); return; }
    a.addEventListener('error', eiAanta);
    a.src = osoite;
    $('kuuntele').hidden = false;
    a.play().catch(paivitaKuuntele);
  }).catch(eiAanta);
  return a;
}

// ---------- Satu ----------

let nykyinen = null; // { luukku, sivut }

async function avaaSatu(n) {
  $('viesti').textContent = '';
  const aani = aloitaAani(n);
  $('satu').hidden = false;
  $('satu-otsikko').textContent = `Luukku ${n}`;
  $('satu-otsikko').hidden = false;
  $('kuva').replaceChildren();
  $('teksti').replaceChildren();
  $('napit').replaceChildren();
  $('sivu').textContent = '';
  let satu = null;
  try {
    const vastaus = await Suoja.hae(`sadut/${kaksi(n)}.json`);
    if (vastaus) satu = await vastaus.json();
  } catch { /* käsitellään alla */ }

  $('satu').hidden = false;
  document.body.style.overflow = 'hidden';

  if (!satu) {
    nykyinen = null;
    $('satu-otsikko').textContent = `Luukku ${n}`;
    $('kuva').replaceChildren(Sadunkuvat.mokkiKuva());
    naytaTeksti(['Tämän luukun satu on vielä matkalla.']);
    lopetaAani();
    $('kuuntele').hidden = true;
    asetaNapit([{ teksti: 'Takaisin kalenteriin', toiminto: suljeSatu }]);
    return;
  }

  merkitseAvatuksi(n);
  const kuvat = await Sadunkuvat.haeKuvat(n);
  if ($('satu').hidden) return; // suljettiin latauksen aikana

  // Kun luukun kuvakohdat on suunniteltu (kuvitus/OHJE.md), käytetään niitä.
  // Muuten yksi sivu jokaista kuvaa kohti, ja ilman kuvia sivu noin 100 sanan välein.
  const kappaleet = satu.kohtaukset.flatMap((k) => k.kappaleet);
  const sanoja = kappaleet.join(' ').split(/\s+/).length;
  const valmisJako = satu.suunniteltu && kuvat.length <= satu.kohtaukset.length;
  const tekstit = valmisJako
    ? satu.kohtaukset.map((k) => k.kappaleet)
    : Sadunkuvat.jaaSivuille(kappaleet, kuvat.length || Math.max(1, Math.round(sanoja / 100)));
  const sivut = tekstit.map((teksti, i) => ({ kuva: kuvat[i] || null, kappaleet: teksti }));

  nykyinen = { luukku: n, sivut, aani, sivu: 0, aanisivu: 0 };
  $('satu-otsikko').textContent = `${n}. ${satu.otsikko}`;
  naytaSivu(0);
  seuraaAanta(aani);
}

function suljeSatu() {
  lopetaAani();
  $('satu').hidden = true;
  document.body.style.overflow = '';
  piirraKalenteri();
}

function asetaNapit(napit) {
  const alue = $('napit');
  alue.innerHTML = '';
  for (const n of napit) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'nappi';
    b.textContent = n.teksti;
    b.addEventListener('click', n.toiminto);
    alue.appendChild(b);
  }
}

function naytaTeksti(kappaleet) {
  $('teksti').replaceChildren(...kappaleet.map((t) => {
    const p = document.createElement('p');
    p.textContent = t;
    return p;
  }));
}

function naytaSivu(i) {
  const { sivut } = nykyinen;
  const sivu = sivut[i];
  if (!sivu) return;
  nykyinen.sivu = i;
  // Otsikko näkyy vain luukun ensimmäisellä sivulla.
  $('satu-otsikko').hidden = i > 0;

  const kuva = $('kuva');
  kuva.classList.toggle('oma', !!sivu.kuva);
  kuva.replaceChildren(sivu.kuva || Sadunkuvat.mokkiKuva());
  naytaTeksti(sivu.kappaleet);
  $('sivu').textContent = `${i + 1} / ${sivut.length}`;
  $('satu').scrollTop = 0;

  const siirry = (s) => {
    const kohdat = ajat[nykyinen.luukku];
    const a = nykyinen.aani;
    // Ääntä siirretään vain, jos siihen kohtaan voi jo kelata. Muuten vaihtuu pelkkä sivu.
    const voiKelata = a.seekable.length > 0 && a.seekable.end(a.seekable.length - 1) >= (kohdat ? kohdat[s] : 0);
    if (soiva === a && voiKelata && kohdat && kohdat.length === sivut.length) {
      a.currentTime = kohdat[s];
      nykyinen.aanisivu = s;
    }
    naytaSivu(s);
  };
  const napit = [];
  if (i > 0) napit.push({ teksti: '← Edellinen', toiminto: () => siirry(i - 1) });
  napit.push(i + 1 < sivut.length
    ? { teksti: 'Jatka →', toiminto: () => siirry(i + 1) }
    : { teksti: 'Takaisin kalenteriin', toiminto: suljeSatu });
  asetaNapit(napit);
}

// ---------- Käynnistys ----------

// Kun puhelin käännetään, kansi maalataan uuteen muotoon.
// Näppäimistö muuttaa vain korkeutta. Silloin ei saa ladata uudelleen, tai kirjoitus katkeaa.
let leveys = window.innerWidth;
window.addEventListener('resize', () => {
  if (window.innerWidth === leveys || document.querySelector('.salaruutu')) return;
  leveys = window.innerWidth;
  const korkea = window.innerWidth < 600 && window.innerHeight > window.innerWidth;
  if (korkea !== KORKEA && $('satu').hidden) location.reload();
});

$('sulje').addEventListener('click', suljeSatu);
$('kuuntele').addEventListener('click', () => {
  if (!soiva) return;
  if (soiva.paused) soiva.play().catch(paivitaKuuntele);
  else soiva.pause();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('satu').hidden) suljeSatu();
});

document.querySelector('.kansi').style.aspectRatio = `${KANSI.w} / ${KUVAKOKO.korkeus}`;
document.querySelector('.kansi').classList.toggle('korkea', KORKEA);
Maalaus.maalaa($('maalaus'));
// Elävä kerros lepää, kun satu on auki.
Maalaus.elava($('elava'), () => !$('satu').hidden);
piirraKalenteri();
if (ESIKATSELU) $('viesti').textContent = 'Esikatselu: kaikki luukut ovat auki.';
