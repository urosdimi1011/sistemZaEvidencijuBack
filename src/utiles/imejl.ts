/**
 * Imejl učenika — jedno mesto za proveru.
 *
 * Polje je opciono, pa se prazan unos ne smatra greškom nego se čuva kao
 * NULL. Tako zatečeni učenici, kojima imejl nikad nije uzet, mogu i dalje
 * da se menjaju bez da se unosi imejl samo da bi izmena prošla.
 *
 * Provera je namerno blaga: hvata očiglednu grešku u kucanju (razmak,
 * nedostaje @, nedostaje tačka u domenu), a ne pokušava da potvrdi da
 * adresa zaista postoji — to se iz forme ionako ne može znati.
 */

/** Najveća dužina imejl adrese po standardu. */
export const MAX_DUZINA_IMEJLA = 254;

// Ime, @, domen sa bar jednom tačkom. Bez razmaka i bez dva @.
const OBLIK_IMEJLA = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

export type ProveraImejla =
  | { ok: true; vrednost: string | null }
  | { ok: false; poruka: string };

/**
 * Sređuje uneti imejl i javlja grešku ako nije upotrebljiv.
 *
 * Prazno (`""`, `null`, sami razmaci) daje `null` — "nije unet".
 * Adresa se čuva malim slovima, da se ista adresa ne bi vodila dvojako.
 */
export function proveriImejl(vrednost: unknown): ProveraImejla {
  if (vrednost === undefined || vrednost === null) {
    return { ok: true, vrednost: null };
  }

  if (typeof vrednost !== "string") {
    return { ok: false, poruka: "Имејл није исправно унет" };
  }

  const sredjen = vrednost.trim().toLowerCase();
  if (sredjen === "") {
    return { ok: true, vrednost: null };
  }

  if (sredjen.length > MAX_DUZINA_IMEJLA) {
    return {
      ok: false,
      poruka: `Имејл не сме бити дужи од ${MAX_DUZINA_IMEJLA} карактера`,
    };
  }

  if (!OBLIK_IMEJLA.test(sredjen)) {
    return {
      ok: false,
      poruka: "Имејл није исправно унет (пример: ime.prezime@gmail.com)",
    };
  }

  return { ok: true, vrednost: sredjen };
}
