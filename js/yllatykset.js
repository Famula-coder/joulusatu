// Aukeava luukku.

const Yllatykset = (() => {
  const vahanLiiketta = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Aukeava luukku ----------

  // Näytetään sadun päälle: puuluukku kasvaa napautetusta kohdasta, ovet aukeavat
  // ja takaa näkyy päivän ensimmäinen kuva. Napautus ohittaa.
  function avaaLuukku(nappi, n) {
    if (vahanLiiketta()) return;
    const alku = nappi.getBoundingClientRect();
    const verho = document.createElement('div');
    verho.className = 'avaus';
    verho.setAttribute('aria-hidden', 'true');
    verho.innerHTML = `
      <div class="avaus-aukko">
        <div class="avaus-kuva"></div>
        <div class="avaus-ovi vasen"></div>
        <div class="avaus-ovi oikea"></div>
        <span class="avaus-numero">${n}</span>
      </div>`;
    document.body.appendChild(verho);

    const aukko = verho.querySelector('.avaus-aukko');
    const loppu = aukko.getBoundingClientRect();
    const dx = alku.left + alku.width / 2 - (loppu.left + loppu.width / 2);
    const dy = alku.top + alku.height / 2 - (loppu.top + loppu.height / 2);
    aukko.animate(
      [{ transform: `translate(${dx}px, ${dy}px) scale(${alku.width / loppu.width})` }, { transform: 'none' }],
      { duration: 550, easing: 'cubic-bezier(.2, .8, .3, 1)' },
    );

    Suoja.osoite(`kuvitus/Luukku${n}-1.jpg`).then((osoite) => {
      if (!osoite) return;
      const kuva = new Image();
      kuva.alt = '';
      kuva.onload = () => verho.querySelector('.avaus-kuva').appendChild(kuva);
      kuva.src = osoite;
    }).catch(() => {});

    let poistettu = false;
    const poista = () => {
      if (poistettu) return;
      poistettu = true;
      verho.classList.add('haipuu');
      setTimeout(() => verho.remove(), 500);
    };
    setTimeout(() => verho.classList.add('auki'), 600);
    setTimeout(poista, 2900);
    verho.addEventListener('click', poista);
  }

  return { avaaLuukku };
})();
