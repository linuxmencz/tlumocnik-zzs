# Tlumočník ZZS

Pomůcka do telefonu pro záchranáře na domluvu s pacientem, který nemluví česky. Záchranář ťukne na českou otázku, telefon ji přehraje v jazyce pacienta a pacient odpoví ťuknutím.

Jazyky: angličtina, němčina, ukrajinština, ruština, vietnamština.

Web: https://linuxmencz.github.io/tlumocnik-zzs/ – po prvním otevření funguje i bez internetu.

## Upozornění

Je to jen pomůcka na domluvu, ne zdravotnický prostředek. Překlady odborně ani rodilými mluvčími zkontrolované nejsou. Používáte na vlastní odpovědnost.

## Údaje

Jména se neukládají a nic se neodesílá. Odpovědi zůstávají jen v telefonu a po 12 hodinách od poslední zapsané se smažou.

## Licence

Kód a texty: [MIT](LICENSE).

Na nahrávky v `audio/` se licence MIT nevztahuje, řídí se podmínkami zdrojů hlasů:

| Jazyk | Hlas | Licence zdroje |
|---|---|---|
| angličtina | [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), `am_michael` (americká výslovnost) | [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0) |
| němčina | [Piper](https://huggingface.co/rhasspy/piper-voices), `de_DE-thorsten-medium` | data CC0 |
| ukrajinština | Piper, `uk_UA-mykyta-high` | data Apache 2.0 |
| ruština | Piper, `ru_RU-dmitri-medium` | data CC0 |
| vietnamština | Piper, `vi_VN-vais1000-medium` | data [VAIS-1000](https://ieee-dataport.org/documents/vais-1000-vietnamese-speech-synthesis-corpus), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

Nahrávky jsou strojově vytvořené těmito hlasy a upravené (ořez ticha, převod do MP3).
