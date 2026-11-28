// Yhteiset apufunktiot kuville.

// Siemennetty satunnaisluku, jotta maalaukset ovat joka kerta samanlaiset.
function rng(siemen) {
  let s = siemen;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// Kansikuvan koko. Kansi maalataan tiedostossa maalaus.js.
const KANSI = { w: 900, h: 1260 };
