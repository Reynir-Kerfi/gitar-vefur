# Gítar – gitar.kerfi.pro

Íslenskur gítarkennsluvefur. Statískur, án gagnagrunns og án utanaðkomandi pakka.

- `content/log/*.json`: eitt lag í hverri skrá. Gripin eru skrifuð í textann svona: `[G]Heims um ból`.
- `content/kennsla/*.md`: kaflarnir tólf. Línur sem byrja á `@` setja inn myndir, t.d. `@grip Am Em`.
- `content/blus.md`, `content/skalar.json`, `content/tabs.json`, `content/myndbond.json`
- `src/`: tónfræði, teikningar, hljóð og útlit.

`node test.js` sannreynir nótur, grip, skala, tabs og tengla. `node build.js` býr til vefinn í `dist/`.
Þegar breyting fer á `main` keyrir GitHub prófin og birtir vefinn.

Myndband birtist aðeins ef `stadfest` er `true` í `content/myndbond.json`.
