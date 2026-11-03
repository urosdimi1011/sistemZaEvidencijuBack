/**
 * Опомена за неизмирену школарину.
 * Покреће се са: npm run test:opomena
 *
 * Текст писма прави сервер, да износ дуга дође из исте рачунице као
 * свуда друго. Ништа се не измишља — цртица је искренија од погођеног
 * податка, па тестови проверавају и да цртице остану где треба.
 */
import {
  napraviNacrtOpomene,
  proveriTekstOpomene,
  brojPraznina,
  datumZaPismo,
  iznosZaPismo,
  PRAZNO,
  MAX_NASLOV,
  MAX_TELO,
} from "../utiles/opomena";
import { podesavanjaMejla, staNedostajeZaMejl } from "../utiles/mejl";
import { mozeDaSaljeOpomenu } from "../utiles/dozvole";

let greske = 0;
let ukupno = 0;

function proveri(opis: string, uslov: boolean, detalj = "") {
  ukupno++;
  if (uslov) console.log(`  OK   ${opis}`);
  else { greske++; console.log(`  ПАД  ${opis} ${detalj}`); }
}

function main() {
  const nacrt = napraviNacrtOpomene({
    imeUcenika: "Петар Петровић",
    iznosDuga: 1234.5,
    nazivSkole: "Средња школа Доситеј",
    datum: new Date(2026, 10, 1),
  });

  console.log("\n=== 1. Шта систем попуњава сам ===");
  proveri("име ученика стоји у наслову", nacrt.naslov.includes("Петар Петровић"));
  proveri("име ученика стоји у тексту", nacrt.telo.includes("Петар Петровић"));
  proveri("износ је уписан", nacrt.telo.includes("1.234,50 ЕУР"), nacrt.telo.slice(0, 0));
  proveri("датум је уписан", nacrt.telo.includes("01.11.2026."));
  proveri("назив школе стоји у потпису", nacrt.telo.includes("Средња школа Доситеј"));

  console.log("\n=== 2. Шта остаје празно ===");
  proveri("тачно 8 непопуњених места", brojPraznina(nacrt.telo) === 8, `-> ${brojPraznina(nacrt.telo)}`);
  proveri("месеци нису погођени", nacrt.telo.includes(`месеце: ${PRAZNO}`));
  proveri("број уговора није погођен", nacrt.telo.includes(`бр. ${PRAZNO}`));
  proveri("број рачуна није погођен", nacrt.telo.includes(`Број рачуна: ${PRAZNO}`));
  proveri("линија за потпис се не броји као празнина", brojPraznina("____________________") === 0);
  proveri("попуњен текст нема празнина", brojPraznina("све попуњено") === 0);

  console.log("\n=== 3. Гранични подаци ===");
  const bezSkole = napraviNacrtOpomene({ imeUcenika: "А", iznosDuga: 1, nazivSkole: null });
  proveri("без назива школе иде цртица", bezSkole.telo.includes(PRAZNO));
  const bezImena = napraviNacrtOpomene({ imeUcenika: "", iznosDuga: 1 });
  proveri("без имена иде цртица, не празнина", bezImena.naslov.includes(PRAZNO));
  proveri("нула се исписује као 0,00", napraviNacrtOpomene({ imeUcenika: "А", iznosDuga: 0 }).telo.includes("0,00 ЕУР"));
  proveri("велики износ има тачке за хиљаде", iznosZaPismo(1596919.76) === "1.596.919,76", `-> ${iznosZaPismo(1596919.76)}`);
  proveri("датум има водеће нуле", datumZaPismo(new Date(2026, 0, 5)) === "05.01.2026.", `-> ${datumZaPismo(new Date(2026, 0, 5))}`);

  console.log("\n=== 4. Провера дотераног текста ===");
  const dobar = proveriTekstOpomene("Наслов", "Тело писма");
  proveri("исправан текст пролази", dobar.ok === true);
  proveri("размаци се скидају", dobar.ok === true && dobar.naslov === "Наслов");
  proveri("празан наслов пада", proveriTekstOpomene("", "тело").ok === false);
  proveri("сами размаци у наслову падају", proveriTekstOpomene("   ", "тело").ok === false);
  proveri("празно тело пада", proveriTekstOpomene("наслов", "").ok === false);
  proveri("наслов није текст", proveriTekstOpomene(123, "тело").ok === false);
  proveri("тело није текст", proveriTekstOpomene("наслов", null).ok === false);
  proveri(`наслов преко ${MAX_NASLOV}`, proveriTekstOpomene("а".repeat(MAX_NASLOV + 1), "тело").ok === false);
  proveri(`тело преко ${MAX_TELO}`, proveriTekstOpomene("наслов", "а".repeat(MAX_TELO + 1)).ok === false);
  proveri("нацрт какав јесте пролази проверу", proveriTekstOpomene(nacrt.naslov, nacrt.telo).ok === true);

  console.log("\n=== 5. Ко сме да шаље ===");
  proveri("админ сме", mozeDaSaljeOpomenu({ role: "admin" }));
  proveri("управа сме", mozeDaSaljeOpomenu({ role: "racunovodja" }));
  proveri("налог школе не сме", !mozeDaSaljeOpomenu({ role: "school_manager", tipUpisa: "redovni" }));
  proveri("без налога не сме", !mozeDaSaljeOpomenu(undefined));

  console.log("\n=== 6. Подешавање поште ===");
  const puno = {
    MAIL_HOST: "smtp.example.com",
    MAIL_PORT: "465",
    MAIL_USER: "skola@example.com",
    MAIL_PASSWORD: "tajna",
  } as any;
  proveri("потпуно подешавање се чита", podesavanjaMejla(puno) !== null);
  proveri("MAIL_FROM пада на MAIL_USER", podesavanjaMejla(puno)?.from === "skola@example.com");
  proveri("нема лозинке → није подешено", podesavanjaMejla({ ...puno, MAIL_PASSWORD: "" }) === null);
  proveri("нема хоста → није подешено", podesavanjaMejla({ ...puno, MAIL_HOST: "" }) === null);
  proveri("порт није број → није подешено", podesavanjaMejla({ ...puno, MAIL_PORT: "abc" }) === null);
  proveri("порт ван опсега → није подешено", podesavanjaMejla({ ...puno, MAIL_PORT: "99999" }) === null);
  proveri("празно подешавање набраја шта фали", staNedostajeZaMejl({} as any).length === 4);
  proveri("потпуно подешавање не фали ништа", staNedostajeZaMejl(puno).length === 0);

  console.log(
    greske === 0
      ? `\nРЕЗУЛТАТ: свих ${ukupno} провера прошло\n`
      : `\nРЕЗУЛТАТ: ${greske} од ${ukupno} провера НИЈЕ прошло\n`
  );
  process.exit(greske === 0 ? 0 : 1);
}

main();
