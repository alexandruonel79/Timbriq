/* =====================================================================
   TIMBRIQ — VANILLA JAVASCRIPT (fără bundler, compatibil file:// & GitHub Pages)
   Funcționalități:
     - Protecție cu parolă temporară (activă până la 11 ianuarie 2027)
     - Banner informativ proiect universitar (cu ascundere pe sesiune)
     - Navigare mobilă (hamburger menu)
     - Coș de cumpărături persistent + drawer lateral + simulare comandă
     - Modal verificare stoc în magazinele partenere (produse.html)
     - Ghiduri interactive cu comenzi rapide copiabile (suport.html)
     - Accordion FAQ accesibil (suport.html)
     - Formular tichet suport tehnic cu număr unic generat (suport.html)
     - Widget discret Asistență Live (suport.html, închis implicit)
     - Filtrare categorii Blog + modal articol complet (blog.html)
     - Formular Contact + hartă interactivă SVG parteneri retail (contact.html)
   ===================================================================== */

(function () {
  'use strict';

  /* ---------- SHA-256 (pure JS, compatibil file:// și https://) ---------- */
  function sha256(str) {
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    const rotr = (n, x) => (x >>> n) | (x << (32 - n));

    let bytes;
    if (typeof TextEncoder !== 'undefined') {
      bytes = new TextEncoder().encode(str);
    } else {
      const encoded = unescape(encodeURIComponent(str));
      bytes = new Uint8Array(encoded.length);
      for (let i = 0; i < encoded.length; i++) bytes[i] = encoded.charCodeAt(i);
    }

    const bitLen = bytes.length * 8;
    const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
    const padded = new Uint8Array(paddedLen);
    padded.set(bytes);
    padded[bytes.length] = 0x80;

    const view = new DataView(padded.buffer);
    const highBits = Math.floor(bitLen / 0x100000000);
    const lowBits = bitLen >>> 0;
    view.setUint32(paddedLen - 8, highBits, false);
    view.setUint32(paddedLen - 4, lowBits, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);

    for (let offset = 0; offset < paddedLen; offset += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(7, w[i - 15]) ^ rotr(18, w[i - 15]) ^ (w[i - 15] >>> 3);
        const s1 = rotr(17, w[i - 2]) ^ rotr(19, w[i - 2]) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }

      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
        const ch = (e & f) ^ ((~e) & g);
        const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
        const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;

        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }

      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }

    return [h0, h1, h2, h3, h4, h5, h6, h7]
      .map(function (v) { return v.toString(16).padStart(8, '0'); })
      .join('');
  }

  /* ---------- Protecție cu parolă temporară ---------- */
  function initPasswordGate() {
    if (document.getElementById('auth-gate')) return;

    const AUTH_KEY = 'timbriq_auth_unlocked';
    const AUTH_HASH = '5ab529b1882656e9edbeed59cd9b47ea81f59a6919e8c8317e279a151fa017ed';
    // Activă până pe 11 ianuarie 2027, ora 23:59:59 (ora României, EET = UTC+2)
    const AUTH_UNTIL_MS = Date.parse('2027-01-12T00:00:00+02:00');

    if (Date.now() >= AUTH_UNTIL_MS) return;

    try {
      if (window.sessionStorage.getItem(AUTH_KEY) === '1') return;
    } catch (e) {
      /* Ignora erori de stocare in medii restrictionate */
    }

    Array.from(document.body.children).forEach(function (el) {
      el.inert = true;
    });
    document.body.classList.add('auth-locked');

    const gate = document.createElement('div');
    gate.id = 'auth-gate';
    gate.className = 'auth-gate';
    gate.setAttribute('role', 'dialog');
    gate.setAttribute('aria-modal', 'true');
    gate.setAttribute('aria-labelledby', 'auth-gate-title');
    gate.innerHTML = [
      '<div class="auth-gate-card" id="auth-gate-card">',
      '  <div class="auth-gate-logo">',
      '    <img src="./assets/logo_nou.jpeg" alt="Timbriq" width="1600" height="1600">',
      '  </div>',
      '  <span class="auth-gate-badge">Acces protejat &bull; Proiect universitar</span>',
      '  <h2 id="auth-gate-title">Introdu parola de acces</h2>',
      '  <p class="auth-gate-desc">Acest website este protejat cu parolă până pe 11 ianuarie 2027.</p>',
      '  <form id="auth-gate-form" novalidate>',
      '    <div class="auth-gate-field">',
      '      <input type="password" id="auth-gate-input" class="auth-gate-input" autocomplete="current-password" placeholder="Parola de acces..." aria-label="Parola de acces" required>',
      '      <button type="button" id="auth-gate-toggle" class="auth-gate-toggle" aria-label="Arată parola" aria-pressed="false">',
      '        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
      '          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>',
      '          <circle cx="12" cy="12" r="3"></circle>',
      '        </svg>',
      '      </button>',
      '    </div>',
      '    <p class="auth-gate-error" id="auth-gate-error" role="alert" aria-live="polite"></p>',
      '    <button type="submit" class="btn btn-primary auth-gate-submit">Accesează site-ul</button>',
      '  </form>',
      '</div>'
    ].join('\n');

    document.body.appendChild(gate);

    const card = document.getElementById('auth-gate-card');
    const form = document.getElementById('auth-gate-form');
    const input = document.getElementById('auth-gate-input');
    const toggle = document.getElementById('auth-gate-toggle');
    const errorEl = document.getElementById('auth-gate-error');

    if (input) input.focus();

    if (toggle && input) {
      toggle.addEventListener('click', function () {
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        toggle.setAttribute('aria-label', show ? 'Ascunde parola' : 'Arată parola');
        toggle.setAttribute('aria-pressed', show ? 'true' : 'false');
        input.focus();
      });
    }

    if (form && input && errorEl) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const candidate = input.value;
        if (sha256(candidate) === AUTH_HASH) {
          try {
            window.sessionStorage.setItem(AUTH_KEY, '1');
          } catch (err) {
            /* Ignora erori de stocare */
          }
          Array.from(document.body.children).forEach(function (el) {
            el.inert = false;
          });
          document.body.classList.remove('auth-locked');
          gate.remove();
        } else {
          errorEl.textContent = 'Parolă incorectă. Încearcă din nou.';
          input.classList.add('is-invalid');
          if (card) {
            card.classList.remove('shake');
            void card.offsetWidth;
            card.classList.add('shake');
          }
          input.select();
          input.focus();
        }
      });

      input.addEventListener('input', function () {
        input.classList.remove('is-invalid');
        errorEl.textContent = '';
      });
    }
  }

  /* ---------- Date Catalog Produse ---------- */
  const PRODUCTS = {
    voxpro: {
      id: 'voxpro',
      name: '2_VOXPRO',
      category: 'Dispozitiv de recunoaștere vocală',
      priceOnline: 218.46,
      priceRetail: 284.00,
      image: './assets/voxpro.svg',
      specs: '11 comenzi rapide • Cel mai ușor de învățat'
    },
    voxair: {
      id: 'voxair',
      name: '2_VOXAIR',
      category: 'Comunicator vocal digital',
      priceOnline: 152.30,
      priceRetail: 198.00,
      image: './assets/voxair.svg',
      specs: '5 profiluri rapide • Personalizare flexibilă'
    }
  };

  /* ---------- Date Parteneri Retail ---------- */
  const STORES = [
    {
      id: 'bucuresti',
      city: 'București',
      partner: 'Showroom Principal & Demo',
      address: 'Zona Splaiul Independenței, București',
      phone: '+40 21 555 0192',
      hours: 'L–V: 09:00–20:00 • S: 10:00–16:00',
      stockVoxpro: 'În stoc (14 buc.)',
      stockVoxair: 'În stoc (9 buc.)'
    },
    {
      id: 'cluj',
      city: 'Cluj-Napoca',
      partner: 'Punct Partener Retail',
      address: 'Zona Centrală, Cluj-Napoca',
      phone: '+40 264 555 000',
      hours: 'L–D: 10:00–21:00',
      stockVoxpro: 'În stoc (8 buc.)',
      stockVoxair: 'În stoc (6 buc.)'
    },
    {
      id: 'timisoara',
      city: 'Timișoara',
      partner: 'Punct Partener Retail',
      address: 'Zona Centrală, Timișoara',
      phone: '+40 256 555 000',
      hours: 'L–D: 10:00–21:00',
      stockVoxpro: 'În stoc (7 buc.)',
      stockVoxair: 'Stoc limitat (3 buc.)'
    },
    {
      id: 'iasi',
      city: 'Iași',
      partner: 'Punct Partener Retail',
      address: 'Zona Centrală, Iași',
      phone: '+40 232 555 000',
      hours: 'L–D: 10:00–21:00',
      stockVoxpro: 'În stoc (6 buc.)',
      stockVoxair: 'În stoc (5 buc.)'
    },
    {
      id: 'brasov',
      city: 'Brașov',
      partner: 'Punct Partener Retail',
      address: 'Zona Centrală, Brașov',
      phone: '+40 268 555 000',
      hours: 'L–D: 10:00–21:00',
      stockVoxpro: 'Stoc limitat (4 buc.)',
      stockVoxair: 'În stoc (5 buc.)'
    }
  ];

  /* ---------- Ghiduri Interactive & Comenzi Rapide (suport.html) ---------- */
  const GUIDES = {
    'guide-voxpro': {
      badge: '2_VOXPRO',
      title: 'Configurare rapidă și comenzi esențiale 2_VOXPRO',
      intro: '2_VOXPRO este conceput să fie cel mai ușor de învățat dispozitiv vocal: conectezi cablul USB-C, rostești 3 fraze scurte și ești gata de lucru. Apasă pe orice comandă de mai jos pentru a o copia:',
      commands: [
        '„Timbriq, rezumat ședință”',
        '„Timbriq, adaugă memento mâine la 10”',
        '„Timbriq, mod liniște apel”',
        '„Timbriq, citește lista de azi”',
        '„Timbriq, repetă ultima notă”',
        '„Timbriq, setează pauză 15 minute”'
      ],
      steps: [
        'Așază 2_VOXPRO pe birou sau în zona centrală a camerei, la 20–30 cm de margine.',
        'Conectează alimentarea USB-C; inelul luminos turcoaz semnalează pornirea în ~15 secunde.',
        'Urmează cele 3 propoziții scurte de calibrare pentru recunoaștere adaptată timbrului tău vocal.',
        'Testează una dintre cele 11 comenzi rapide și activează confirmarea vocală pentru acțiuni importante.'
      ]
    },
    'guide-voxair': {
      badge: '2_VOXAIR',
      title: 'Personalizarea celor 5 profiluri rapide pe 2_VOXAIR',
      intro: 'Cu 2_VOXAIR îți organizezi ziua pe 5 profiluri vocale pe care le adaptezi exact pe limbajul tău natural — acasă, la studio sau în deplasare. Apasă pe o comandă pentru a o copia:',
      commands: [
        '„Air, pornește sesiune focus”',
        '„Air, salvează idee nouă”',
        '„Air, mod înregistrare”',
        '„Air, pauză activă 10 minute”',
        '„Air, arhivează notița curentă”'
      ],
      steps: [
        'Alege cele 5 activități pe care le repeți cel mai des în timpul zilei.',
        'Asociază câte o expresie scurtă și naturală fiecărui profil (diferită clar de celelalte).',
        'Reglează sensibilitatea microfonului în funcție de acustica camerei sau a biroului.',
        'Testează pe rând toate cele 5 profiluri și salvează configurația în memoria internă.'
      ]
    },
    'guide-ecosystem': {
      badge: 'Ecosistem Timbriq',
      title: 'Folosirea împreună: 2_VOXPRO + 2_VOXAIR',
      intro: 'Într-un birou activ sau acasă, cele două dispozitive se completează natural: 2_VOXPRO preia comenzile de precizie și agendă, iar 2_VOXAIR gestionează scurtăturile personalizate. Exemple de comenzi:',
      commands: [
        '„Timbriq, pregătește agenda zilei”',
        '„Air, activează profil de lucru”',
        '„Timbriq, notează termen livrare”',
        '„Air, pornește timer editare”'
      ],
      steps: [
        'Păstrează cuvinte de activare distincte („Timbriq” pentru 2_VOXPRO, „Air” pentru 2_VOXAIR).',
        'Plasează 2_VOXPRO în zona de lucru principală și 2_VOXAIR la îndemână în zona creativă.',
        'Verifică actualizările periodice de firmware — instalarea durează sub 2 minute și este gratuită.',
        'Dacă ai întrebări punctuale, deschide un tichet prioritar din formularul de pe această pagină.'
      ]
    }
  };

  /* ---------- Date Articole Complete Blog (blog.html) ---------- */
  const ARTICLES = {
    'alegere-voxpro-voxair': {
      category: 'Ghiduri',
      date: '14 Decembrie 2026',
      readTime: '6 min citire',
      title: 'Cum alegi între 2_VOXPRO și 2_VOXAIR?',
      content: `
        <p>Atunci când te decizi să integrezi comanda vocală în rutina zilnică, prima întrebare practică este simplă: ți se potrivește mai bine dispozitivul de recunoaștere vocală <strong>2_VOXPRO</strong> sau comunicatorul vocal digital <strong>2_VOXAIR</strong>?</p>
        <h4>Când este 2_VOXPRO alegerea potrivită?</h4>
        <p>2_VOXPRO excelează atunci când viteza, precizia și simplitatea absolută contează cel mai mult. Cu <strong>11 comenzi rapide dedicate</strong>, protecție avansată împotriva erorilor în medii zgomotoase și o interfață gândită să fie <strong>cea mai ușor de învățat de pe piață</strong>, dispozitivul este pregătit pentru utilizare imediată fără manuale stufoase.</p>
        <ul>
          <li><strong>Asistenți și echipe de birou:</strong> dictare rapidă, programări și rezumate clare, fără întreruperi.</li>
          <li><strong>Utilizatori casnici:</strong> control vocal stabil și intuitiv din primul minut după conectare.</li>
          <li><strong>Părinți și familii:</strong> ușor de folosit de oricine din casă, fără setări complicate.</li>
        </ul>
        <h4>Când merită să alegi 2_VOXAIR?</h4>
        <p>2_VOXAIR este proiectat ca un comunicator compact și flexibil: oferă <strong>5 profiluri rapide</strong>, recunoaștere clară între comenzile apropiate și posibilitate amplă de personalizare. La un preț online transparent de <strong>$152.30</strong> ($198.00 în magazinele partenere), este alegerea preferată de creatori de conținut și de cei care vor să-și modeleze propriul flux de lucru.</p>
        <h4>De ce funcționează excelent împreună?</h4>
        <p>Mulți clienți Timbriq încep cu 2_VOXPRO ($218.46 online) pentru operațiunile de bază și adaugă ulterior 2_VOXAIR pentru rutine creative și automatizări personalizate. Ambele produse beneficiază de garanție 2 ani cu înlocuire rapidă și de suport tehnic dedicat.</p>
      `,
      ctaText: 'Compară produsele în catalog',
      ctaHref: './produse.html#comparatie'
    },
    'birou-5-comenzi': {
      category: 'Productivitate',
      date: '08 Decembrie 2026',
      readTime: '5 min citire',
      title: '5 comenzi vocale care economisesc 1 oră/zi la birou',
      content: `
        <p>Pentru asistenții executivi și echipele administrative, timpul pierdut nu vine din sarcinile mari, ci din zecile de întreruperi mici: blocarea ecranului, căutarea agendei, redactarea rapidă a rezumatelor și confirmările repetitive.</p>
        <p>Cu <strong>2_VOXPRO</strong> (11 comenzi rapide, protecție avansată la erori și configurare intuitivă), aceste micro-sarcini pot fi preluate vocal, cu mâinile libere și fără teama unor interpretări greșite.</p>
        <h4>1. „Rezumat ședință”</h4>
        <p>Transformă instant notițele verbale de după un apel într-o listă structurată de acțiuni și termene limită — economisind în medie 15 minute după fiecare întâlnire.</p>
        <h4>2. „Reprogramare prioritară”</h4>
        <p>Actualizează rapid intervalele orare și declanșează notificări interne fără a întrerupe apelul curent sau fluxul de lucru din documente.</p>
        <h4>3. „Memento factură / termen”</h4>
        <p>Confirmarea vocală inteligentă verifică automat datele critice (sume, date calendaristice), eliminând greșelile de transcriere în perioadele aglomerate.</p>
        <h4>4. „Mod liniște apel”</h4>
        <p>Pregătește biroul digital pentru videoconferințe importante printr-o singură comandă vocală, reducând zgomotul de fundal și notificările nerelevante.</p>
        <h4>5. „Lista de dimineață”</h4>
        <p>La începutul zilei, 2_VOXPRO îți redă și ordonează prioritățile salvate din seara precedentă — un ritual de 2 minute care oferă claritate pentru întreaga zi.</p>
      `,
      ctaText: 'Vezi fișa tehnică 2_VOXPRO',
      ctaHref: './produse.html#voxpro'
    },
    'creatori-voxair': {
      category: 'Ghiduri',
      date: '02 Decembrie 2026',
      readTime: '5 min citire',
      title: 'Cum personalizezi fluxul creativ cu 2_VOXAIR',
      content: `
        <p>Creatorii de conținut și utilizatorii casnici au un ritm diferit față de birourile clasice: alternează rapid între înregistrare, editare, cercetare și pauze scurte. Atingerea repetată a tastaturii sau a meniurilor poate rupe ușor concentrarea.</p>
        <p><strong>2_VOXAIR</strong> a fost construit exact pentru această libertate, combinând <strong>5 profiluri rapide</strong> cu opțiuni flexibile de personalizare — la un preț transparent online de <strong>$152.30</strong>.</p>
        <h4>Pasul 1: Definește cele 5 blocuri ale zilei</h4>
        <p>Grupează cele 5 profiluri în funcție de etapa creativă: <em>Captură idei</em>, <em>Sesiune Focus 45 min</em>, <em>Verificare audio/iluminare</em>, <em>Pauză activă</em> și <em>Arhivare rapidă</em>.</p>
        <h4>Pasul 2: Personalizează comenzile pe limbajul tău natural</h4>
        <p>Nu trebuie să memorezi fraze rigide. Poți seta expresii scurte pe care le folosești deja în mod natural în studio sau acasă, astfel încât totul să se simtă firesc.</p>
        <h4>Pasul 3: Păstrează formulări clare și distincte</h4>
        <p>Recunoașterea atentă a comenzilor ajută dispozitivul să facă diferența clară între „Stop sesiune” și „Salvează idee”, reducând declanșările accidentale în timpul filmărilor sau apelurilor.</p>
        <h4>Sfaturi bonus pentru acasă</h4>
        <p>Dacă ai deja un 2_VOXPRO în living sau birou, păstrează 2_VOXAIR în zona de lucru creativă. Cele două dispozitive se completează natural și folosesc același ghid simplu de configurare în 5 minute.</p>
      `,
      ctaText: 'Descoperă 2_VOXAIR',
      ctaHref: './produse.html#voxair'
    },
    'parinti-usor-de-invatat': {
      category: 'Studii de caz',
      date: '25 Noiembrie 2026',
      readTime: '6 min citire',
      title: 'Tehnologia vocală pentru părinți: de ce contează să fie simplu din prima zi',
      content: `
        <p>În familiile active, tehnologia își pierde utilitatea imediat ce cere ore de configurare sau asistență permanentă. Multe dispozitive vocale de pe piață au meniuri încâlcite și instrucțiuni lungi, ceea ce duce rapid la frustrare și abandonarea produsului în sertar.</p>
        <h4>Ce înseamnă concret un dispozitiv ușor de învățat?</h4>
        <p>Am testat <strong>2_VOXPRO</strong> direct cu părinți și utilizatori aflați la primul dispozitiv vocal. Rezultatul a fost clar: poți trece de la deschiderea cutiei la prima comandă funcțională în mai puțin de 5 minute, urmând ghidul vizual în 4 pași.</p>
        <h4>Concluzii din comunitatea Timbriq</h4>
        <p>Într-un sondaj intern realizat cu familii din București, Cluj-Napoca și Brașov, utilizatorii au evidențiat trei beneficii zilnice clare:</p>
        <ul>
          <li><strong>Zero bariere de vârstă:</strong> atât părinții, cât și bunicii folosesc dispozitivul fără aplicații complicate.</li>
          <li><strong>Protecție la erori:</strong> comenzile rostite în bucătărie sau în timp ce copiii se joacă nu generează acțiuni greșite.</li>
          <li><strong>Liniște sufletească:</strong> garanția de 2 ani cu înlocuire rapidă și echipa de suport dedicat elimină stresul post-achiziție.</li>
        </ul>
        <p>Concluzia este simplă: ușurința reală în utilizare nu este doar un detaliu de design, ci diferența dintre un gadget complicat și un ajutor de încredere în fiecare zi.</p>
      `,
      ctaText: 'Vezi ghidul „Start în 5 minute”',
      ctaHref: './suport.html#start-5-min'
    }
  };

  /* ---------- Utilitare ---------- */
  const STORAGE_KEY = 'timbriq_cart_v1';

  function formatUSD(value) {
    return '$' + Number(value).toFixed(2);
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function generateCode(prefix) {
    const num = Math.floor(1000 + Math.random() * 9000);
    return prefix + '-2026-' + num;
  }

  function loadCart() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return typeof parsed === 'object' && parsed !== null ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function saveCart(cart) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch (e) {
      /* Ignora erori de stocare in medii restrictionate */
    }
  }

  let cart = loadCart();
  let checkoutMode = false;
  let lastOrderCode = null;
  let toastTimer = null;

  /* ---------- Toast Notification ---------- */
  function ensureToast() {
    let el = document.getElementById('timbriq-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'timbriq-toast';
      el.className = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    return el;
  }

  function showToast(msg) {
    const el = ensureToast();
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 2800);
  }

  /* ---------- Banner Proiect Universitar ---------- */
  function initProjectBanner() {
    const banner = document.getElementById('project-banner');
    const closeBtn = document.getElementById('project-banner-close');
    if (!banner || !closeBtn) return;

    const BANNER_KEY = 'timbriq_project_banner_dismissed';

    try {
      if (window.sessionStorage.getItem(BANNER_KEY) === '1') {
        banner.classList.add('dismissed');
        return;
      }
    } catch (e) {
      /* Ignora erori de stocare in medii restrictionate */
    }

    closeBtn.addEventListener('click', function () {
      banner.classList.add('dismissed');
      try {
        window.sessionStorage.setItem(BANNER_KEY, '1');
      } catch (e) {
        /* Ignora erori de stocare */
      }
    });
  }

  /* ---------- Navigatie Mobila ---------- */
  function initMobileNav() {
    const toggle = document.querySelector('.menu-toggle');
    const nav = document.querySelector('.main-nav');
    if (!toggle || !nav) return;

    toggle.addEventListener('click', function () {
      const isOpen = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    nav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });

    document.addEventListener('click', function (e) {
      if (nav.classList.contains('open') && !nav.contains(e.target) && !toggle.contains(e.target)) {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- Coș de Cumpărături (Drawer Global) ---------- */
  function injectCartDrawer() {
    if (document.getElementById('cart-drawer')) return;

    const backdrop = document.createElement('div');
    backdrop.id = 'cart-backdrop';
    backdrop.className = 'drawer-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');

    const drawer = document.createElement('aside');
    drawer.id = 'cart-drawer';
    drawer.className = 'cart-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-label', 'Coș de cumpărături Timbriq');
    drawer.setAttribute('aria-hidden', 'true');

    drawer.innerHTML = [
      '<div class="drawer-header">',
      '  <h2>Coșul tău Timbriq</h2>',
      '  <button type="button" class="icon-close" data-close-cart aria-label="Închide coșul">',
      '    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
      '  </button>',
      '</div>',
      '<div class="drawer-body" id="cart-drawer-body"></div>',
      '<div class="drawer-footer" id="cart-drawer-footer"></div>'
    ].join('');

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    backdrop.addEventListener('click', closeCartDrawer);
    drawer.querySelector('[data-close-cart]').addEventListener('click', closeCartDrawer);
  }

  function getCartCount() {
    return Object.keys(cart).reduce(function (sum, id) {
      return sum + (PRODUCTS[id] ? cart[id] : 0);
    }, 0);
  }

  function getCartSubtotal() {
    return Object.keys(cart).reduce(function (sum, id) {
      return sum + (PRODUCTS[id] ? PRODUCTS[id].priceOnline * cart[id] : 0);
    }, 0);
  }

  function updateCartBadges() {
    const count = getCartCount();
    document.querySelectorAll('.cart-badge').forEach(function (badge) {
      badge.textContent = String(count);
      badge.classList.toggle('has-items', count > 0);
    });
  }

  function renderCartDrawer() {
    const body = document.getElementById('cart-drawer-body');
    const footer = document.getElementById('cart-drawer-footer');
    if (!body || !footer) return;

    if (lastOrderCode) {
      body.innerHTML = [
        '<div class="cart-empty">',
        '  <div class="icon-box" style="margin:0 auto 14px;background:#D1FAE5;color:#059669;">',
        '    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
        '  </div>',
        '  <h3 style="color:#0F294A;margin-bottom:8px;">Comandă simulată confirmată!</h3>',
        '  <p>Numărul comenzii tale este <strong>' + escapeHTML(lastOrderCode) + '</strong>. Aceasta este o simulare demonstrativă — nu s-a efectuat nicio plată reală.</p>',
        '  <p style="font-size:0.84rem;">Vei primi confirmarea și ghidul „Start în 5 minute” pe adresa de email introdusă.</p>',
        '  <button type="button" class="btn btn-navy btn-sm" id="cart-reset-order">Înapoi la coș</button>',
        '</div>'
      ].join('');
      footer.innerHTML = '';
      const resetBtn = document.getElementById('cart-reset-order');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          lastOrderCode = null;
          checkoutMode = false;
          renderCartDrawer();
        });
      }
      return;
    }

    const ids = Object.keys(cart).filter(function (id) {
      return PRODUCTS[id] && cart[id] > 0;
    });

    if (ids.length === 0) {
      body.innerHTML = [
        '<div class="cart-empty">',
        '  <div class="icon-box" style="margin:0 auto 14px;">',
        '    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>',
        '  </div>',
        '  <h3 style="color:#0F294A;">Coșul tău este gol</h3>',
        '  <p>Descoperă dispozitivele vocale 2_VOXPRO și 2_VOXAIR cu preț online transparent și garanție 2 ani.</p>',
        '  <a href="./produse.html" class="btn btn-primary btn-sm">Descoperă produsele</a>',
        '</div>'
      ].join('');
      footer.innerHTML = '';
      return;
    }

    if (checkoutMode) {
      const total = getCartSubtotal();
      body.innerHTML = [
        '<button type="button" class="btn btn-outline btn-sm" id="cart-back-items" style="margin-bottom:14px;">← Înapoi la produse</button>',
        '<h3 style="font-size:1.05rem;margin-bottom:6px;">Finalizare comandă (Simulare)</h3>',
        '<p style="font-size:0.84rem;color:#64748B;margin-bottom:12px;">Completează datele pentru a genera o confirmare demo. Nu se procesează plăți reale.</p>',
        '<form class="checkout-form" id="checkout-form">',
        '  <div class="form-group"><label for="co-name">Nume complet *</label><input class="form-control" type="text" id="co-name" required placeholder="Ex: Andrei Popescu"></div>',
        '  <div class="form-group"><label for="co-email">Email *</label><input class="form-control" type="email" id="co-email" required placeholder="nume@exemplu.ro"></div>',
        '  <div class="form-group"><label for="co-city">Oraș & adresă livrare *</label><input class="form-control" type="text" id="co-city" required placeholder="București, Str. Exemplu nr. 12"></div>',
        '  <div id="co-feedback" class="form-feedback error" role="alert"></div>',
        '  <button type="submit" class="btn btn-primary" style="width:100%;margin-top:6px;">Confirmă comanda (' + formatUSD(total) + ')</button>',
        '</form>'
      ].join('');
      footer.innerHTML = '<div style="font-size:0.78rem;color:#64748B;text-align:center;">Transport gratuit • Preț transparent fără reduceri artificiale</div>';

      document.getElementById('cart-back-items').addEventListener('click', function () {
        checkoutMode = false;
        renderCartDrawer();
      });

      document.getElementById('checkout-form').addEventListener('submit', function (e) {
        e.preventDefault();
        const name = document.getElementById('co-name').value.trim();
        const email = document.getElementById('co-email').value.trim();
        const city = document.getElementById('co-city').value.trim();
        const fb = document.getElementById('co-feedback');

        if (!name || !city || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          fb.textContent = 'Te rugăm să completezi numele, adresa de livrare și o adresă de email validă.';
          fb.classList.add('show');
          return;
        }
        fb.classList.remove('show');
        lastOrderCode = generateCode('TBQ');
        cart = {};
        saveCart(cart);
        updateCartBadges();
        renderCartDrawer();
      });
      return;
    }

    body.innerHTML = ids.map(function (id) {
      const p = PRODUCTS[id];
      const qty = cart[id];
      return [
        '<div class="cart-item">',
        '  <div class="cart-item-img"><img src="' + p.image + '" alt="' + escapeHTML(p.name) + '"></div>',
        '  <div class="cart-item-info">',
        '    <h4>' + escapeHTML(p.name) + '</h4>',
        '    <div class="cart-item-sub">' + escapeHTML(p.specs) + ' • ' + formatUSD(p.priceOnline) + ' / buc.</div>',
        '    <div class="cart-item-controls">',
        '      <div class="qty-box">',
        '        <button type="button" class="qty-btn" data-qty-dec="' + id + '" aria-label="Scade cantitatea">−</button>',
        '        <span class="qty-val">' + qty + '</span>',
        '        <button type="button" class="qty-btn" data-qty-inc="' + id + '" aria-label="Crește cantitatea">+</button>',
        '      </div>',
        '      <span class="cart-item-price">' + formatUSD(p.priceOnline * qty) + '</span>',
        '    </div>',
        '    <button type="button" class="cart-remove" data-qty-rem="' + id + '">Elimină</button>',
        '  </div>',
        '</div>'
      ].join('');
    }).join('');

    const subtotal = getCartSubtotal();
    footer.innerHTML = [
      '<div class="cart-total-row"><span>Subtotal online</span><strong>' + formatUSD(subtotal) + '</strong></div>',
      '<div class="cart-total-row"><span>Livrare curier rapid</span><strong style="color:#059669;">Gratuit</strong></div>',
      '<div class="cart-total-row grand"><span>Total de plată</span><span>' + formatUSD(subtotal) + '</span></div>',
      '<button type="button" class="btn btn-primary" id="cart-start-checkout" style="width:100%;">Simulează plasarea comenzii</button>'
    ].join('');

    body.querySelectorAll('[data-qty-inc]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.getAttribute('data-qty-inc');
        cart[id] = (cart[id] || 0) + 1;
        saveCart(cart);
        updateCartBadges();
        renderCartDrawer();
      });
    });

    body.querySelectorAll('[data-qty-dec]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.getAttribute('data-qty-dec');
        if (cart[id] > 1) {
          cart[id] -= 1;
        } else {
          delete cart[id];
        }
        saveCart(cart);
        updateCartBadges();
        renderCartDrawer();
      });
    });

    body.querySelectorAll('[data-qty-rem]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.getAttribute('data-qty-rem');
        delete cart[id];
        saveCart(cart);
        updateCartBadges();
        renderCartDrawer();
      });
    });

    document.getElementById('cart-start-checkout').addEventListener('click', function () {
      checkoutMode = true;
      renderCartDrawer();
    });
  }

  function openCartDrawer() {
    injectCartDrawer();
    renderCartDrawer();
    document.getElementById('cart-backdrop').classList.add('open');
    document.getElementById('cart-drawer').classList.add('open');
    document.getElementById('cart-drawer').setAttribute('aria-hidden', 'false');
    document.getElementById('cart-backdrop').setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
  }

  function closeCartDrawer() {
    const backdrop = document.getElementById('cart-backdrop');
    const drawer = document.getElementById('cart-drawer');
    if (!backdrop || !drawer) return;
    backdrop.classList.remove('open');
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
  }

  function initCart() {
    injectCartDrawer();
    updateCartBadges();

    document.querySelectorAll('[data-open-cart]').forEach(function (btn) {
      btn.addEventListener('click', openCartDrawer);
    });

    document.querySelectorAll('[data-add-cart]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.getAttribute('data-add-cart');
        if (!PRODUCTS[id]) return;
        lastOrderCode = null;
        checkoutMode = false;
        cart[id] = (cart[id] || 0) + 1;
        saveCart(cart);
        updateCartBadges();
        showToast(PRODUCTS[id].name + ' a fost adăugat în coș.');
        openCartDrawer();
      });
    });
  }

  /* ---------- Modal Helper ---------- */
  function openModal(backdropEl) {
    if (!backdropEl) return;
    backdropEl.classList.add('open');
    backdropEl.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
  }

  function closeModal(backdropEl) {
    if (!backdropEl) return;
    backdropEl.classList.remove('open');
    backdropEl.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
  }

  /* ---------- Modal Verificare Stoc Magazine (produse.html) ---------- */
  function initStockModal() {
    const modal = document.getElementById('stock-modal');
    if (!modal) return;

    const titleEl = document.getElementById('stock-modal-title');
    const listEl = document.getElementById('stock-modal-list');

    document.querySelectorAll('[data-check-stock]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const productName = btn.getAttribute('data-check-stock');
        const isPro = productName === '2_VOXPRO';
        const retailPrice = isPro ? '$284.00' : '$198.00';

        titleEl.textContent = 'Stoc în magazinele partenere — ' + productName;
        listEl.innerHTML = [
          '<p style="font-size:0.88rem;color:#64748B;margin-bottom:14px;">Preț în magazinele partenere: <strong>' + retailPrice + '</strong>. Disponibilitatea este orientativă pentru demonstrații locale.</p>',
          '<div class="stock-list">' + STORES.map(function (s) {
            const status = isPro ? s.stockVoxpro : s.stockVoxair;
            const isLimited = status.indexOf('limitat') !== -1;
            return [
              '<div class="stock-row">',
              '  <div>',
              '    <strong>' + escapeHTML(s.city) + ' — ' + escapeHTML(s.partner) + '</strong>',
              '    <span>' + escapeHTML(s.address) + ' • ' + escapeHTML(s.hours) + '</span>',
              '  </div>',
              '  <span class="badge ' + (isLimited ? 'badge-neutral' : 'badge-success') + '">' + escapeHTML(status) + '</span>',
              '</div>'
            ].join('');
          }).join('') + '</div>',
          '<div style="margin-top:18px;text-align:right;"><a href="./contact.html#parteneri" class="btn btn-outline btn-sm">Vezi harta partenerilor →</a></div>'
        ].join('');

        openModal(modal);
      });
    });

    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal(modal);
    });
    modal.querySelectorAll('[data-close-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () { closeModal(modal); });
    });
  }

  /* ---------- Ghiduri Interactive Modal (suport.html) ---------- */
  function initGuideModal() {
    const modal = document.getElementById('guide-modal');
    if (!modal) return;

    const badgeEl = document.getElementById('guide-modal-badge');
    const titleEl = document.getElementById('guide-modal-title');
    const bodyEl = document.getElementById('guide-modal-body');

    function openGuide(key) {
      const guide = GUIDES[key];
      if (!guide) return;

      badgeEl.textContent = guide.badge;
      titleEl.textContent = guide.title;
      bodyEl.innerHTML = [
        '<p>' + escapeHTML(guide.intro) + '</p>',
        '<h4 style="margin-top:16px;">Exemple de comenzi vocale</h4>',
        '<div class="command-chips">' + guide.commands.map(function (cmd) {
          return '<button type="button" class="command-chip" data-copy-cmd="' + escapeHTML(cmd) + '">' + escapeHTML(cmd) + '</button>';
        }).join('') + '</div>',
        '<h4>Pași recomandați</h4>',
        '<ul class="checklist">' + guide.steps.map(function (step) {
          return '<li><span>' + escapeHTML(step) + '</span></li>';
        }).join('') + '</ul>'
      ].join('');

      bodyEl.querySelectorAll('[data-copy-cmd]').forEach(function (chip) {
        chip.addEventListener('click', function () {
          const text = chip.getAttribute('data-copy-cmd');
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).catch(function () {});
          }
          chip.classList.add('copied');
          showToast('Comandă copiată: ' + text);
          setTimeout(function () {
            chip.classList.remove('copied');
          }, 1400);
        });
      });

      openModal(modal);
    }

    document.querySelectorAll('[data-open-guide]').forEach(function (card) {
      card.addEventListener('click', function () {
        openGuide(card.getAttribute('data-open-guide'));
      });
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openGuide(card.getAttribute('data-open-guide'));
        }
      });
    });

    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal(modal);
    });
    modal.querySelectorAll('[data-close-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () { closeModal(modal); });
    });
  }

  /* ---------- FAQ Accordion (suport.html) ---------- */
  function initFAQ() {
    document.querySelectorAll('.faq-question').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const item = btn.closest('.faq-item');
        const answer = item.querySelector('.faq-answer');
        const isOpen = item.classList.contains('open');

        document.querySelectorAll('.faq-item.open').forEach(function (other) {
          if (other !== item) {
            other.classList.remove('open');
            other.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
            other.querySelector('.faq-answer').style.maxHeight = null;
          }
        });

        if (isOpen) {
          item.classList.remove('open');
          btn.setAttribute('aria-expanded', 'false');
          answer.style.maxHeight = null;
        } else {
          item.classList.add('open');
          btn.setAttribute('aria-expanded', 'true');
          answer.style.maxHeight = answer.scrollHeight + 'px';
        }
      });
    });
  }

  /* ---------- Formular Tichet Suport (suport.html) ---------- */
  function initTicketForm() {
    const form = document.getElementById('ticket-form');
    const feedback = document.getElementById('ticket-feedback');
    if (!form || !feedback) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const name = document.getElementById('tk-name').value.trim();
      const email = document.getElementById('tk-email').value.trim();
      const product = document.getElementById('tk-product').value;
      const desc = document.getElementById('tk-desc').value.trim();

      if (!name || !desc || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        feedback.className = 'form-feedback error show';
        feedback.textContent = 'Te rugăm să completezi numele, o adresă de email validă și descrierea solicitării.';
        return;
      }

      const code = generateCode('SUP');
      feedback.className = 'form-feedback success show';
      feedback.innerHTML = '<strong>Tichet înregistrat: ' + code + '</strong><br>Îți mulțumim, ' + escapeHTML(name) + '. Echipa de suport tehnic a preluat solicitarea pentru <strong>' + escapeHTML(product) + '</strong> și va răspunde prioritar la ' + escapeHTML(email) + ' (simulare locală).';
      form.reset();
    });
  }

  /* ---------- Widget Asistență Live (suport.html, închis implicit) ---------- */
  function initChatWidget() {
    const launcher = document.getElementById('chat-launcher');
    const panel = document.getElementById('chat-panel');
    const closeBtn = document.getElementById('chat-close');
    const messages = document.getElementById('chat-messages');
    const form = document.getElementById('chat-form');
    const input = document.getElementById('chat-input');
    if (!launcher || !panel || !messages || !form || !input) return;

    function addMessage(text, who) {
      const div = document.createElement('div');
      div.className = 'chat-msg ' + who;
      div.textContent = text;
      messages.appendChild(div);
      messages.scrollTop = messages.scrollHeight;
    }

    function replyFor(text) {
      const t = text.toLowerCase();
      if (t.indexOf('voxpro') !== -1 || t.indexOf('invat') !== -1 || t.indexOf('învăț') !== -1 || t.indexOf('eroare') !== -1) {
        return '2_VOXPRO este cel mai ușor de învățat dispozitiv vocal: include 11 comenzi rapide și protecție avansată împotriva erorilor. Prețul online transparent este $218.46.';
      }
      if (t.indexOf('voxair') !== -1 || t.indexOf('custom') !== -1 || t.indexOf('personaliz') !== -1) {
        return '2_VOXAIR oferă 5 profiluri rapide și personalizare flexibilă pe limbajul tău natural. Este ideal pentru creatori și utilizatori casnici, la $152.30 online.';
      }
      if (t.indexOf('garant') !== -1 || t.indexOf('defect') !== -1 || t.indexOf('inlocu') !== -1) {
        return 'Toate dispozitivele Timbriq au 2 ani garanție cu înlocuire rapidă prin echipa noastră de suport tehnic dedicat.';
      }
      if (t.indexOf('livr') !== -1 || t.indexOf('pret') !== -1 || t.indexOf('preț') !== -1 || t.indexOf('magazin') !== -1) {
        return 'Online pe alexandruonel79.github.io/Timbriq livrarea este gratuită ($218.46 / $152.30). În magazinele fizice partenere prețurile sunt $284.00 / $198.00 și includ demo live.';
      }
      if (t.indexOf('config') !== -1 || t.indexOf('instal') !== -1 || t.indexOf('5 min') !== -1) {
        return 'Configurarea durează 5 minute: Dezabalează → Conectează → Calibrează vocea → Prima comandă. Găsești și ghidurile interactive cu comenzi rapide mai sus!';
      }
      return 'Îți mulțumim pentru mesaj! Pentru detalii tehnice punctuale ne poți lăsa un tichet mai jos sau scrie la demo@timbriq.example (L–V: 08:30–19:00).';
    }

    launcher.addEventListener('click', function () {
      const open = panel.classList.toggle('open');
      launcher.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        panel.classList.remove('open');
        launcher.setAttribute('aria-expanded', 'false');
      });
    }

    document.querySelectorAll('.chat-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        const q = chip.textContent;
        addMessage(q, 'user');
        setTimeout(function () {
          addMessage(replyFor(q), 'bot');
        }, 280);
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const val = input.value.trim();
      if (!val) return;
      addMessage(val, 'user');
      input.value = '';
      setTimeout(function () {
        addMessage(replyFor(val), 'bot');
      }, 320);
    });
  }

  /* ---------- Blog Filtrare + Modal Articol (blog.html) ---------- */
  function initBlog() {
    const filterBtns = document.querySelectorAll('.filter-btn');
    const cards = document.querySelectorAll('.blog-card');
    const countEl = document.getElementById('blog-count');
    const modal = document.getElementById('article-modal');

    if (filterBtns.length && cards.length) {
      filterBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          const cat = btn.getAttribute('data-filter');
          filterBtns.forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');

          let visible = 0;
          cards.forEach(function (card) {
            const match = cat === 'Toate' || card.getAttribute('data-category') === cat;
            card.hidden = !match;
            if (match) visible += 1;
          });

          if (countEl) {
            countEl.textContent = visible + (visible === 1 ? ' articol afișat' : ' articole afișate');
          }
        });
      });
    }

    if (modal) {
      const catEl = document.getElementById('article-modal-cat');
      const titleEl = document.getElementById('article-modal-title');
      const metaEl = document.getElementById('article-modal-meta');
      const bodyEl = document.getElementById('article-modal-body');

      document.querySelectorAll('[data-open-article]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const key = btn.getAttribute('data-open-article');
          const art = ARTICLES[key];
          if (!art) return;

          catEl.textContent = art.category;
          titleEl.textContent = art.title;
          metaEl.textContent = art.date + ' • ' + art.readTime;
          bodyEl.innerHTML = art.content + '<div style="margin-top:22px;padding-top:16px;border-top:1px solid #E2E8F0;"><a href="' + art.ctaHref + '" class="btn btn-primary btn-sm">' + escapeHTML(art.ctaText) + '</a></div>';
          openModal(modal);
        });
      });

      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeModal(modal);
      });
      modal.querySelectorAll('[data-close-modal]').forEach(function (btn) {
        btn.addEventListener('click', function () { closeModal(modal); });
      });
    }
  }

  /* ---------- Contact Form + Hartă Parteneri (contact.html) ---------- */
  function initContact() {
    const form = document.getElementById('contact-form');
    const feedback = document.getElementById('contact-feedback');

    if (form && feedback) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const name = document.getElementById('ct-name').value.trim();
        const email = document.getElementById('ct-email').value.trim();
        const message = document.getElementById('ct-message').value.trim();

        if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          feedback.className = 'form-feedback error show';
          feedback.textContent = 'Te rugăm să completezi câmpurile obligatorii (nume, email valid și mesaj).';
          return;
        }

        const ref = generateCode('MSG');
        feedback.className = 'form-feedback success show';
        feedback.innerHTML = '<strong>Mesaj trimis cu succes (' + ref + ')</strong><br>Îți mulțumim, ' + escapeHTML(name) + '! Echipa Timbriq îți va răspunde în cel mai scurt timp pe ' + escapeHTML(email) + ' (simulare locală).';
        form.reset();
      });
    }

    const pins = document.querySelectorAll('.map-pin');
    const cards = document.querySelectorAll('.partner-card');

    function setActiveCity(cityId) {
      pins.forEach(function (p) {
        p.classList.toggle('active', p.getAttribute('data-city') === cityId);
      });
      cards.forEach(function (c) {
        c.classList.toggle('active', c.getAttribute('data-city') === cityId);
      });
    }

    pins.forEach(function (pin) {
      pin.addEventListener('click', function () {
        const city = pin.getAttribute('data-city');
        setActiveCity(city);
      });
      pin.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setActiveCity(pin.getAttribute('data-city'));
        }
      });
    });

    cards.forEach(function (card) {
      card.addEventListener('click', function () {
        setActiveCity(card.getAttribute('data-city'));
      });
    });
  }

  /* ---------- Închidere globală cu tasta Escape ---------- */
  function initEscapeKey() {
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      closeCartDrawer();
      document.querySelectorAll('.modal-backdrop.open').forEach(function (m) {
        closeModal(m);
      });
      const nav = document.querySelector('.main-nav.open');
      const toggle = document.querySelector('.menu-toggle');
      if (nav && toggle) {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- Inițializare ---------- */
  if (document.body) {
    initPasswordGate();
  } else {
    document.addEventListener('DOMContentLoaded', initPasswordGate);
  }

  document.addEventListener('DOMContentLoaded', function () {
    initPasswordGate();
    initProjectBanner();
    initMobileNav();
    initCart();
    initStockModal();
    initGuideModal();
    initFAQ();
    initTicketForm();
    initChatWidget();
    initBlog();
    initContact();
    initEscapeKey();
    if (document.getElementById('auth-gate')) {
      Array.from(document.body.children).forEach(function (el) {
        if (el.id !== 'auth-gate') el.inert = true;
      });
    }
  });
})();
