/**
 * Провера имејла ученика.
 * Покреће се са: npm run test:imejl
 *
 * Поље је ОПЦИОНО — затечених ученика има много и њима имејл никад није
 * узет. Зато празан унос није грешка него значи „није унет“.
 */
import { proveriImejl, MAX_DUZINA_IMEJLA } from "../utiles/imejl";

let greske = 0;
let ukupno = 0;

function proveri(opis: string, uslov: boolean, detalj = "") {
  ukupno++;
  if (uslov) console.log(`  OK   ${opis}`);
  else { greske++; console.log(`  ПАД  ${opis} ${detalj}`); }
}

function prolazi(opis: string, unos: unknown, ocekivano: string | null) {
  const r = proveriImejl(unos);
  proveri(
    opis,
    r.ok === true && r.vrednost === ocekivano,
    r.ok ? `-> ${r.vrednost}` : `-> одбијено: ${r.poruka}`
  );
}

function pada(opis: string, unos: unknown) {
  const r = proveriImejl(unos);
  proveri(opis, r.ok === false, `-> прихваћено`);
}

function main() {
  console.log("\n=== 1. Празно значи „није унет“ ===");
  prolazi("празан текст", "", null);
  prolazi("сами размаци", "   ", null);
  prolazi("null", null, null);
  prolazi("поље уопште није послато", undefined, null);

  console.log("\n=== 2. Исправне адресе ===");
  prolazi("обична", "pera@gmail.com", "pera@gmail.com");
  prolazi("са тачком у имену", "ime.prezime@gmail.com", "ime.prezime@gmail.com");
  prolazi("домен са две тачке", "pera@mail.co.rs", "pera@mail.co.rs");
  prolazi("са цртицом и бројем", "pera-92_x@skola-dositej.rs", "pera-92_x@skola-dositej.rs");
  prolazi("са плусом", "pera+skola@gmail.com", "pera+skola@gmail.com");

  console.log("\n=== 3. Сређивање уноса ===");
  prolazi("размаци око адресе се скидају", "  pera@gmail.com  ", "pera@gmail.com");
  prolazi("велика слова се своде на мала", "Pera.Peric@GMAIL.com", "pera.peric@gmail.com");
  proveri(
    "иста адреса двојако укуцана даје исту вредност",
    (proveriImejl(" PERA@Gmail.COM ") as any).vrednost ===
      (proveriImejl("pera@gmail.com") as any).vrednost
  );

  console.log("\n=== 4. Очигледне грешке у куцању ===");
  pada("нема мајмунчета", "peragmail.com");
  pada("нема домена", "pera@");
  pada("нема имена", "@gmail.com");
  pada("домен без тачке", "pera@gmail");
  pada("размак у средини", "pera peric@gmail.com");
  pada("два мајмунчета", "pera@@gmail.com");
  pada("тачка на крају домена", "pera@gmail.");
  pada("домен почиње тачком", "pera@.com");
  pada("само мајмунче", "@");

  console.log("\n=== 5. Дужина и тип ===");
  const dugacak = "a".repeat(MAX_DUZINA_IMEJLA - 10) + "@gmail.com";
  prolazi(`тачно ${MAX_DUZINA_IMEJLA} карактера пролази`, dugacak, dugacak);
  pada(`преко ${MAX_DUZINA_IMEJLA} карактера`, "a".repeat(MAX_DUZINA_IMEJLA) + "@gmail.com");
  pada("број уместо текста", 123);
  pada("објекат уместо текста", { email: "pera@gmail.com" });

  console.log("\n=== 6. Порука о грешци ===");
  const r = proveriImejl("peragmail.com");
  proveri(
    "порука је на српском и даје пример",
    r.ok === false && r.poruka.includes("пример"),
    r.ok ? "" : `-> ${r.poruka}`
  );

  console.log(
    greske === 0
      ? `\nРЕЗУЛТАТ: свих ${ukupno} провера прошло\n`
      : `\nРЕЗУЛТАТ: ${greske} од ${ukupno} провера НИЈЕ прошло\n`
  );
  process.exit(greske === 0 ? 0 : 1);
}

main();
