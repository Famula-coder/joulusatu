// Uuden version tunnistus. Julkaisu kirjoittaa sivulle window.VERSIO ja tiedoston versio.json.
// Jos ne eroavat, näytetään iso nappi, jolla sivu haetaan uudelleen.
// Omalla koneella (ei window.VERSIO) mitään ei tehdä.

(() => {
  const nykyinen = window.VERSIO;
  if (!nykyinen) return;
  const VALI = 10 * 60 * 1000;
  let nappi = null;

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

  async function tarkista() {
    try {
      const vastaus = await fetch(`versio.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!vastaus.ok) return;
      const { versio } = await vastaus.json();
      if (versio && versio !== nykyinen) naytaNappi(versio);
    } catch { /* ei nettiyhteyttä, kokeillaan myöhemmin uudelleen */ }
  }

  tarkista();
  // Kotinäytön sovellus jää usein taustalle auki, joten tarkistetaan aina kun siihen palataan.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tarkista(); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) tarkista(); });
  setInterval(tarkista, VALI);
})();
