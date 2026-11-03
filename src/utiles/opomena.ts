/**
 * Opomena za neizmirenu školarinu — tekst pisma.
 *
 * Predložak je dao klijent. Sistem zna samo datum, iznos duga, ime
 * učenika i naziv škole; sve ostalo (broj ugovora, broj računa, meseci na
 * koje se dug odnosi, telefon, član ugovora, ime direktora) stoji kao
 * crtica i popunjava je zaposleni pre slanja.
 *
 * Tekst se pravi NA SERVERU, iako ga zaposleni posle može doterati.
 * Razlog je iznos: on mora da dođe iz iste računice koja se koristi svuda
 * drugde (`obracunUcenika`), a ne da ga front sam sklopi — pismo koje ode
 * roditelju sa pogrešnim dugom je gora greška od већине осталих.
 *
 * Ništa se ne izmišlja — crtica je iskrenija od pogođenog podatka.
 */

/** Oznaka za podatak koji sistem ne zna; zaposleni je popunjava. */
export const PRAZNO = "__________";

export interface PodaciZaOpomenu {
  imeUcenika: string;
  iznosDuga: number;
  nazivSkole?: string | null;
  datum?: Date;
}

export interface NacrtOpomene {
  naslov: string;
  telo: string;
}

/** Datum u obliku "01.11.2026." */
export function datumZaPismo(datum: Date = new Date()): string {
  const d = String(datum.getDate()).padStart(2, "0");
  const m = String(datum.getMonth() + 1).padStart(2, "0");
  return `${d}.${m}.${datum.getFullYear()}.`;
}

/** Iznos u obliku "1.234,50" */
export function iznosZaPismo(iznos: number): string {
  return new Intl.NumberFormat("sr-RS", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(iznos) || 0);
}

/** Koliko je crtica ostalo nepopunjeno; duži niz (potpis) se ne broji. */
export function brojPraznina(tekst: unknown): number {
  if (typeof tekst !== "string") return 0;
  return (tekst.match(/(?<!_)_{10}(?!_)/g) || []).length;
}

export function napraviNacrtOpomene({
  imeUcenika,
  iznosDuga,
  nazivSkole,
  datum = new Date(),
}: PodaciZaOpomenu): NacrtOpomene {
  const danas = datumZaPismo(datum);
  const iznos = iznosZaPismo(iznosDuga);
  const skola = nazivSkole || PRAZNO;
  const ucenik = imeUcenika?.trim() || PRAZNO;

  const naslov = `Опомена за неизмирену школарину — ${ucenik}`;

  const telo = `Поштовани/а,

Овим путем Вас обавештавамо да, према евиденцији наше школске службе за финансије, на дан ${danas} износ дуга по основу неизмирених школарина за Ваше дете ${ucenik} износи укупно ${iznos} ЕУР, а који се односи на рате за месеце: ${PRAZNO}.

У складу са закљученим Уговором о школовању бр. ${PRAZNO} од ${PRAZNO} рок за уплату месечне рате је најкасније до 5. у месецу за претходни месец.

Имајући у виду досадашњу коректну сарадњу, овим путем Вас позивамо да најкасније у року од 5 радних дана од пријема ове опомене, извршите уплату дугованог износа на текући рачун школе:

  • НЛБ банка
  • Број рачуна: ${PRAZNO}
  • Позив на број: број уговора

Молимо Вас да доказ о извршеној уплати (потврду о уплати) доставите секретаријату школе лично или путем е-поште на адресу ${PRAZNO}, ради уредног књижења уплатница.

Напомињемо да уколико износ дуга не буде измирен у наведеном року, школа ће бити принуђена да примени одредбе члана ${PRAZNO} Уговора о школовању, што укључује:

  • Покретање законских мера наплате потраживања путем надлежних правних институција (уз обрачун законске затезне камате и припадајућих трошкова поступка).
  • Привремену обуставу похађања наставе или пружања редовних образовних услуга до потпуног измирења доспелих обавеза.

Верујемо да ћемо, у обостраном интересу, а пре свега у интересу редовног напредовања Вашег детета, овај административни проблем превазићи мирним путем и без потребе за предузимањем даљих правних корака.

За сва питања и договор око евентуалног репрограма или специфичних околности, стојимо Вам на располагању путем контакт телефона ${PRAZNO} или лично у просторијама школе.

С поштовањем,

У Београду, ${danas}

${skola}

____________________
директор/ка, ${PRAZNO}`;

  return { naslov, telo };
}

/** Gornje granice, da se kroz izmenjen nacrt ne pošalje bilo šta. */
export const MAX_NASLOV = 300;
export const MAX_TELO = 20000;

export type ProveraTeksta =
  | { ok: true; naslov: string; telo: string }
  | { ok: false; poruka: string };

/**
 * Provera teksta koji je zaposleni dotеrao pre slanja.
 *
 * Tekst dolazi sa klijenta, pa ne sme da se veruje ni njegovoj dužini ni
 * tome da uopšte postoji.
 */
export function proveriTekstOpomene(
  naslov: unknown,
  telo: unknown
): ProveraTeksta {
  const n = typeof naslov === "string" ? naslov.trim() : "";
  const t = typeof telo === "string" ? telo.trim() : "";

  if (!n) return { ok: false, poruka: "Наслов мејла не сме бити празан" };
  if (!t) return { ok: false, poruka: "Текст мејла не сме бити празан" };
  if (n.length > MAX_NASLOV) {
    return {
      ok: false,
      poruka: `Наслов не сме бити дужи од ${MAX_NASLOV} карактера`,
    };
  }
  if (t.length > MAX_TELO) {
    return {
      ok: false,
      poruka: `Текст не сме бити дужи од ${MAX_TELO} карактера`,
    };
  }

  return { ok: true, naslov: n, telo: t };
}
