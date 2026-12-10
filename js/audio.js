// Přehrávání předem namluvených vět
export function audioPath(lang, id, slow = false) {
  return `audio/${lang}/${id}${slow ? '-slow' : ''}.mp3`;
}

export function createPlayer(AudioCtor, lang = 'en') {
  // Jeden prvek pro všechno: nová věta tím přeruší předchozí
  const audio = new AudioCtor();
  let latest = 0;

  return {
    stop: () => audio.pause(),
    async play(id, { slow = false } = {}) {
      const mine = ++latest;
      audio.pause();
      audio.src = audioPath(lang, id, slow);
      try {
        // play() musí zaznít hned po ťuknutí, jinak ho iPhone zablokuje
        await audio.play();
        return true;
      } catch {
        // Přerušení další větou není chyba
        return mine !== latest;
      }
    },
  };
}
