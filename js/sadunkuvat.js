// Satujen kuvat ovat omia kuvia kansiossa kuvitus/:
//   Luukku1-1.jpg, Luukku1-2.jpg, ...  (käy myös .jpeg, .png, .webp)
// Jos luukulla ei ole vielä kuvia, näytetään mökki kansimaalauksesta.

const Sadunkuvat = (() => {
  const PAATTEET = ['jpg', 'jpeg', 'png', 'webp', 'JPG', 'JPEG', 'PNG'];

  function lataa(osoite) {
    return new Promise((valmis) => {
      const kuva = new Image();
      kuva.onload = () => valmis(kuva);
      kuva.onerror = () => valmis(null);
      kuva.src = osoite;
    });
  }

  async function haeKuva(luukku, i) {
    for (const p of PAATTEET) {
      const osoite = await Suoja.osoite(`kuvitus/Luukku${luukku}-${i}.${p}`);
      // Salatussa versiossa kuva on jo haettu, joten sen piirtymistä ei odoteta:
      // lukitussa puhelimessa kuvat eivät piirry, ja odotus pysäyttäisi koko sadun.
      const kuva = osoite && Suoja.paalla ? Object.assign(new Image(), { src: osoite }) : osoite ? await lataa(osoite) : null;
      if (kuva) {
        kuva.alt = `Luukku ${luukku}, kuva ${i}`;
        return kuva;
      }
    }
    return null;
  }

  // Hakee luukun kuvat numerojärjestyksessä ensimmäiseen puuttuvaan asti.
  // Kuvat ladataan kuuden erissä yhtä aikaa, jotta satu aukeaa puhelimella nopeasti.
  async function haeKuvat(luukku) {
    const eka = await haeKuva(luukku, 1);
    if (!eka) return [];
    const kuvat = [eka];
    let alku = 2;
    let koko = 5;
    while (alku <= 40) {
      const era = await Promise.all(Array.from({ length: koko }, (_, k) => haeKuva(luukku, alku + k)));
      const puuttuu = era.indexOf(null);
      kuvat.push(...(puuttuu < 0 ? era : era.slice(0, puuttuu)));
      if (puuttuu >= 0) break;
      alku += koko;
      koko = 1; // yleensä kuvia on kuusi: tarkistetaan lisäkuvat yksi kerrallaan
    }
    return kuvat;
  }

  let mokki = null;
  function mokkiKuva() {
    if (!mokki) {
      mokki = document.createElement('canvas');
      Maalaus.maalaa(mokki, true);
    }
    const kangas = document.createElement('canvas');
    kangas.width = 1440;
    kangas.height = 1080;
    kangas.setAttribute('role', 'img');
    kangas.setAttribute('aria-label', 'Punainen sukumökki talvi-iltana');
    kangas.getContext('2d').drawImage(mokki, 0, 880, 1800, 1350, 0, 0, 1440, 1080);
    return kangas;
  }

  // Jakaa kappaleet järjestyksessä n sivulle, joilla on suunnilleen yhtä paljon sanoja.
  function jaaSivuille(kappaleet, n) {
    const sanat = kappaleet.map((k) => k.split(/\s+/).length);
    const kaikki = sanat.reduce((a, b) => a + b, 0);
    const sivut = Array.from({ length: n }, () => []);
    let kertyma = 0;
    kappaleet.forEach((k, i) => {
      const sivu = Math.min(n - 1, Math.floor(((kertyma + sanat[i] / 2) / kaikki) * n));
      sivut[sivu].push(k);
      kertyma += sanat[i];
    });
    return sivut;
  }

  return { haeKuvat, mokkiKuva, jaaSivuille };
})();
