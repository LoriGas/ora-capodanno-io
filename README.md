# 🍾 ORA CAPODANNO IO — Multiplayer Party Game per Smartphone

Un gioco party multiplayer ignorante e spumeggiante in stile **Mario Party**, progettato **mobile-first** per smartphone e pronto per essere pubblicato gratuitamente su **GitHub Pages** senza bisogno di alcun server backend!

## ✨ Caratteristiche

- **🌐 Multiplayer Online tra Smartphone (Zero Backend)**: crea una stanza con codice a 4 caratteri, **link diretto** o **QR Code** (WebRTC P2P tramite PeerJS).
- **📱 Modalità Locale (Pass & Play) + Bot AI**: gioca fino a **12 giocatori** (online da smartphone o in locale/Bot).
- **🗺️ 3 Tabelloni Selezionabili**:
  - 🍾 **Piazza Mezzanotte** — classica e spumeggiante.
  - 🧨 **Botti Galattici** — caos totale con più caselle Evento, Sfida e Negozio!
  - 🏝️ **Isola Prosecco** — percorso esteso con colpi di scena!
- **🔥 Ultimi 2 Turni FEVER & Spallate sul Tabellone**: negli ultimi 2 turni le Stelle scendono a `15 🪙`, Blu `+6 🪙`, Rosse `-6 🪙`, atterrare su un rivale innesca una **Spallata ruba-monete**, e sulla casella Duello `⚔️` scegli tu chi derubare!
- **🎒 7 Oggetti Speciali**: Dado Doppio, **Dado Triplo (3–18 passi!)**, Fungo Turbo, Scudo Party, Calamita Monete, Teletrasporto Stella e **👻 Fantasma Ladro (ruba 8 monete o 1 STELLA!)**.
- **🎰 Roulette Minigiochi + 4 Stelle Bonus**: estrazione animata prima di ogni minigioco e 4 Stelle Bonus sul podio (Riccone, Campione Minigiochi, Maratoneta, Caselle Rosse).
- **🎮 20 Minigiochi 3D PvP Tutti-Contro-Tutti (WebGL / Three.js)** — ispirati a **Mario Party** e **Fall Guys**, con animazioni squash-and-stretch dei personaggi, joystick touch a schermo, supporto verticale & orizzontale, arene che si espandono dinamicamente e fino a 12 giocatori insieme:
  1. **Autoscontro 3D** 💥 — respingenti da flipper, Power-Up Gigante & Turbo, piattaforma che si restringe!
  2. **Ruba la Corona 3D** 👑 — muri di copertura, 2 portali teletrasporto e serie x3!
  3. **Patata Bollente 3D** 💣 — pilastri, molle di salto e bonus BRIVIDO (+10) all'ultimo secondo!
  4. **Pavimento che Crolla 3D** 🌈 — *Hex-a-Gone* su 2 piani verticali e piastrelle d'oro!
  5. **Rissa per l'Oro 3D** 🪙 — mega-diamanti, meteore annunciate da cerchi a terra e furto monete in dash!
  6. **Gara Drift PvP 3D** 🏎️ — traffico mobile, rampe di salto e Nitro manuale!
  7. **Jump Club 3D** 🎡 — 8 spicchi che crollano e inversione improvvisa delle barre rotanti!
  8. **Colore Giusto 3D** 🚨 — lava ribollente, spintoni e cristallo d'oro sulle isole a rischio!
  9. **1-2-3 Stella 3D** 🚦 — robot gigante col laser 3D dagli occhi e 4 muri di copertura!
  10. **Corsa Pendoli 3D** 🌊 — percorso a 4 fasi: pendoli, barre rotanti, pistoni e pedane turbo!
  11. **Onde Shock 3D** ⚡ — torre Tesla Boss con onde shock, fulmini mirati e celle energia!
  12. **Palle di Fuoco 3D** 🔥 — 4 pilastri e 3 Power-Up al centro (Triplo Sparo, Scudo x2, Mega-Palle)!
  13. **Spacca-Forzieri 3D** 🎁 — Forziere Boss da 3 colpi e 2 seghe rotanti di pattuglia!
  14. **Tavola Ballerina 3D** 🌪️ — tavola che si inclina sul peso reale dei giocatori, sfere spinate e stelle sui bordi!
  15. **Vernicia Tutto 3D** 🎨 — *Turf War* su griglia 3D con Bomba Vernice 3x3 e Mega Secchio a croce!
  16. **Calcio Caos 3D** ⚽ — 4 porte neon, 2 palloni giganti (uno d'ORO da +18 pt) e super calcio!
  17. **Pagine Schiacciatutto 3D** 📚 — *Mario Party Booksquirm*: corri nei buchi luminosi prima che la pagina gigante ti schiacci!
  18. **Pinguini Valanga 3D** 🐧 — *Mario Party Pushy Penguins*: schiva le ondate di pinguini 3D e Pinguini Reali sul ghiaccio!
  19. **Calcia-Bombe 3D** 💣 — Bob-ombe camminanti 3D: calcia le bombe contro gli avversari prima del BOOM!
  20. **Corda Infuocata 3D** 🔥 — *Mario Party Hot Rope Jump*: salta la corda di fuoco 3D con finte di velocità!
- **🏆 Stelle Bonus & Podio Finale**: Stella Riccone e Stella Minigiochi con coriandoli.

## 🚀 Come pubblicarlo su GitHub Pages (in 1 minuto)

1. Crea una nuova repository su GitHub (es. `star-fiesta`).
2. Carica tutti i file di questa cartella nel branch `main`:
   ```bash
   git init
   git add .
   git commit -m "Star Fiesta party game"
   git branch -M main
   git remote add origin https://github.com/TUO_USERNAME/star-fiesta.git
   git push -u origin main
   ```
3. Su GitHub vai su **Settings → Pages**.
4. In **Build and deployment → Source**, scegli **Deploy from a branch**, seleziona **`main`** e cartella **`/ (root)`**, poi clicca **Save**.
5. Apri `https://TUO_USERNAME.github.io/star-fiesta/` dagli smartphone!
