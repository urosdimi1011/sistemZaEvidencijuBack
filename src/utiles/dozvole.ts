/**
 * Ko šta sme — jedno mesto za sve.
 *
 * Do sada su ova pravila stajala samo na frontu (`hasPermission`), pa su
 * dugmad bila sakrivena ali rute nezaštićene: nalog uprave je mogao da
 * upiše ili obriše učenika позивом API-ја, иако дугме није ни видео.
 * Сакривено дугме није заштита.
 *
 * Podela posla po nalozima:
 *   admin          — sve
 *   uprava        — unosi uplate redovnim učenicima i pretražuje
 *                    učenike; ne upisuje učenike
 *   (vrsta učenika se proverava u utiles/pristupUplatama)
 *   nalog škole    — upisuje svoje učenike; uplate samo ako vodi redovne
 */

export interface NalogZaDozvole {
  role?: string | null;
  tipUpisa?: string | null;
}

/**
 * Upis, izmena i brisanje učenika.
 *
 * Uprava (računovodstvo) učenike samo gleda — ona vodi uplate. Učenike
 * upisuje škola, a ispravlja administrator.
 */
export function mozeDaMenjaUcenike(user: NalogZaDozvole | undefined): boolean {
  return user?.role === "admin" || user?.role === "school_manager";
}

/**
 * Unos nove uplate.
 *
 * Nalozi škole koji vode redovne učenike sami evidentiraju njihove
 * uplate; nalozi za vanredne to ne rade.
 */
export function mozeDaUnosiUplate(user: NalogZaDozvole | undefined): boolean {
  if (user?.role === "admin" || user?.role === "racunovodja") return true;
  return user?.role === "school_manager" && user?.tipUpisa === "redovni";
}

/**
 * Izmena i brisanje već unete uplate.
 *
 * Ostaje kod administratora — ispravka zatečene uplate menja i dug
 * učenika i proviziju menadžera, pa ne sme da se radi uzgred.
 */
export function mozeDaMenjaUplate(user: NalogZaDozvole | undefined): boolean {
  return user?.role === "admin";
}

/**
 * Kartica sa brojem upisanih učenika iznad spiska.
 *
 * Vidi je samo administrator. Nalozi škola rade sa svojim učenicima, a
 * upravi bi tu stajao zbir SVIH škola, jer njen nalog nije vezan ni za
 * jednu — a to nije njen posao.
 */
export function mozeDaVidiBrojUpisanih(
  user: NalogZaDozvole | undefined
): boolean {
  return user?.role === "admin";
}

/**
 * Slanje opomene za neizmirenu školarinu.
 *
 * Službeno pismo roditelju šalje služba koja vodi naplatu — uprava i
 * administrator. Nalozi škola upisuju učenike, ali ne dopisuju se sa
 * roditeljima u ime škole.
 */
export function mozeDaSaljeOpomenu(user: NalogZaDozvole | undefined): boolean {
  return user?.role === "admin" || user?.role === "racunovodja";
}

/** Isplate menadžeru vodi samo administrator. */
export function mozeDaVodiIsplateMenadzeru(
  user: NalogZaDozvole | undefined
): boolean {
  return user?.role === "admin";
}
