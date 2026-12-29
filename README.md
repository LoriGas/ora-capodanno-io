# 🍾 ORA CAPODANNO IO — Multiplayer Party Game per Smartphone

Un gioco party multiplayer ignorante e spumeggiante in stile **Mario Party**, progettato **mobile-first** per smartphone e pronto per essere pubblicato gratuitamente su **GitHub Pages** senza bisogno di alcun server backend!

## ✨ Caratteristiche

- **🌐 Multiplayer Online tra Smartphone (Zero Backend)**: crea una stanza con codice a 4 caratteri, **link diretto** o **QR Code** (WebRTC P2P tramite PeerJS).
- **📱 Modalità Locale (Pass & Play) + Bot AI**: gioca fino a **12 giocatori** (online da smartphone o in locale/Bot).
- **🗺️ 2 Tabelloni Selezionabili**:
  - 🍾 **Piazza Mezzanotte** — classica e spumeggiante.
  - 🧨 **Botti Galattici** — caos totale con più caselle Evento, Sfida e Negozio!
- **🎒 5 Oggetti Speciali**: Dado Doppio, Fungo Turbo, Scudo Party, Calamita Monete e Teletrasporto Stella.
- **🎮 14 Minigiochi 3D PvP Tutti-Contro-Tutti (WebGL / Three.js)** — ispirati a **Mario Party** e **Fall Guys**, con joystick touch a schermo, supporto verticale & orizzontale e fino a 12 giocatori insieme nella stessa arena 3D:
  1. **Autoscontro 3D** 💥 — spintona gli amici giù dalla piattaforma che si restringe!
  2. **Ruba la Corona 3D** 👑 — insegui chi ha la corona d'oro e tamponalo per rubargliela!
  3. **Patata Bollente 3D** 💣 — passa la bomba 3D a un amico prima che esploda!
  4. **Pavimento che Crolla 3D** 🌈 — *Hex-a-Gone*: taglia la strada agli altri e salta i buchi!
  5. **Rissa per l'Oro 3D** 🪙 — lotta nell'arena 3D per diamanti e monete evitando le bombe!
  6. **Gara Drift PvP 3D** 🏎️ — gara testa a testa in 3D con coni e pedane Nitro!
  7. **Jump Club 3D** 🎡 — stile *Fall Guys*: salta la barra rotante sempre più veloce!
  8. **Colore Giusto 3D** 🚨 — stile *Mario Party Hexagon Heat*: corri sul colore salvo e spintona gli altri nella lava!
  9. **1-2-3 Stella 3D** 🚦 — Verde corri, Giallo attenzione, Rosso fermo immobile!
  10. **Corsa Pendoli 3D** 🌊 — percorso a ostacoli stile *Fall Guys* con pendoli giganti oscillanti!
  11. **Onde Shock 3D** ⚡ — salta le onde elettriche 3D sparate dalla torre Tesla centrale!
  12. **Palle di Fuoco 3D** 🔥 — rissa dodgeball 3D tutti contro tutti a colpi di sfere infuocate!
  13. **Spacca-Forzieri 3D** 🎁 — distruggi i forzieri giganti 3D e raccogli la pioggia di monete!
  14. **Tavola Ballerina 3D** 🌪️ — resisti sulla piattaforma 3D che si inclina e spintona via i rivali!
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
