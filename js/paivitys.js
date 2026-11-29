// Uuden version tunnistus. Julkaisu kirjoittaa sivulle window.VERSIO ja tiedoston versio.json.
// Jos ne eroavat, sivu hakee uuden version itse. Kesken sadun tai kirjoittamisen odotetaan.
// Iso nappi näytetään vain, jos automaattinen haku ei jostain syystä tuonut uutta versiota.
// Omalla koneella (ei window.VERSIO) mitään ei tehdä.

(() => {
  const nykyinen = window.VERSIO;
  if (!nykyinen) return;
  const VALI = 10 * 60 * 1000;
  let nappi = null;
  let odottava = null;

  function paivita(uusi) {
    // Uusi osoite ohittaa puhelimen välimuistin. Muut valinnat (esim. esikatselu) säilyvät.
    const osoite = new URL(location.href);
    osoite.searchParams.set('u', uusi);
    location.replace(osoite.href);
  }

  function naytaNappi(uusi) {
    if (!nappi) {
      nappi = document.createElement('button');
      nappi.type = 'button';
      nappi.className = 'paivitys';
      nappi.innerHTML = `
        <svg viewBox="0 0 24 24" width="44" height="44" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M19.800 2.800v5.400h-5.400z" fill="currentColor"/></svg>
        <span><strong>Paina tästä!</strong><small>Uusi versio on valmis</small></span>`;
      document.body.appendChild(nappi);
    }
    nappi.onclick = () => paivita(uusi);
  }

  // Käyttäjää ei keskeytetä: ei kesken sadun eikä kesken salasanan kirjoittamisen.
  function kiireinen() {
    const satu = document.getElementById('satu');
    const kentta = document.getElementById('salasana');
    return !satu.hidden || !!(kentta && kentta.value);
  }

  // Sama versio haetaan itsestään vain kerran, ettei sivu jää latautumaan loputtomasti.
  const yritetty = (uusi) => new URL(location.href).searchParams.get('u') === uusi;

  function toimi() {
    if (!odottava) return;
    if (yritetty(odottava)) naytaNappi(odottava);
    else if (!kiireinen()) paivita(odottava);
  }

  async function tarkista() {
    try {
      const vastaus = await fetch(`versio.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!vastaus.ok) return;
      const { versio } = await vastaus.json();
      if (versio && versio !== nykyinen) { odottava = versio; toimi(); }
    } catch { /* ei nettiyhteyttä, kokeillaan myöhemmin uudelleen */ }
  }

  tarkista();
  // Kun satu suljetaan, odottanut päivitys haetaan heti.
  new MutationObserver(toimi).observe(document.getElementById('satu'), { attributes: true, attributeFilter: ['hidden'] });
  // Kotinäytön sovellus jää usein taustalle auki, joten tarkistetaan aina kun siihen palataan.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tarkista(); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) tarkista(); });
  setInterval(tarkista, VALI);
})();
