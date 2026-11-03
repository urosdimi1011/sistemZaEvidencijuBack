/**
 * Ко шта сме.
 * Покреће се са: npm run test:dozvole
 *
 * Правила су раније стајала само на фронту, па су дугмад била сакривена
 * а руте незаштићене. Сакривено дугме није заштита — ови тестови чувају
 * да се то не врати.
 */
import {
  mozeDaMenjaUcenike,
  mozeDaUnosiUplate,
  mozeDaMenjaUplate,
  mozeDaVodiIsplateMenadzeru,
  mozeDaVidiBrojUpisanih,
} from "../utiles/dozvole";

let greske = 0;
let ukupno = 0;

function proveri(opis: string, uslov: boolean) {
  ukupno++;
  if (uslov) console.log(`  OK   ${opis}`);
  else { greske++; console.log(`  ПАД  ${opis}`); }
}

const admin = { role: "admin" };
const uprava = { role: "racunovodja" };
const skolaRedovni = { role: "school_manager", tipUpisa: "redovni" };
const skolaVanredni = { role: "school_manager", tipUpisa: "vandredni" };
const skolaBezTipa = { role: "school_manager", tipUpisa: null };

function main() {
  console.log("\n=== Упис, измена и брисање ученика ===");
  proveri("админ сме", mozeDaMenjaUcenike(admin));
  proveri("налог школе (редовни) сме", mozeDaMenjaUcenike(skolaRedovni));
  proveri("налог школе (ванредни) сме", mozeDaMenjaUcenike(skolaVanredni));
  proveri("УПРАВА НЕ СМЕ", !mozeDaMenjaUcenike(uprava));
  proveri("непознат налог не сме", !mozeDaMenjaUcenike({ role: "nesto" }));
  proveri("без налога не сме", !mozeDaMenjaUcenike(undefined));

  console.log("\n=== Унос нове уплате ===");
  proveri("админ сме", mozeDaUnosiUplate(admin));
  proveri("УПРАВА СМЕ", mozeDaUnosiUplate(uprava));
  proveri("налог школе за редовне сме", mozeDaUnosiUplate(skolaRedovni));
  proveri("налог школе за ванредне не сме", !mozeDaUnosiUplate(skolaVanredni));
  proveri("налог школе без врсте уписа не сме", !mozeDaUnosiUplate(skolaBezTipa));
  proveri("без налога не сме", !mozeDaUnosiUplate(undefined));

  console.log("\n=== Измена и брисање унете уплате ===");
  proveri("админ сме", mozeDaMenjaUplate(admin));
  proveri("управа не сме", !mozeDaMenjaUplate(uprava));
  proveri("налог школе за редовне не сме", !mozeDaMenjaUplate(skolaRedovni));
  proveri("налог школе за ванредне не сме", !mozeDaMenjaUplate(skolaVanredni));

  console.log("\n=== Исплате менаџеру ===");
  proveri("админ сме", mozeDaVodiIsplateMenadzeru(admin));
  proveri("управа не сме", !mozeDaVodiIsplateMenadzeru(uprava));
  proveri("налог школе не сме", !mozeDaVodiIsplateMenadzeru(skolaRedovni));

  console.log("\n=== Број уписаних изнад списка ===");
  proveri("админ види", mozeDaVidiBrojUpisanih(admin));
  proveri(
    "управа НЕ види (њој би то био збир свих школа)",
    !mozeDaVidiBrojUpisanih(uprava)
  );
  proveri("налог школе за редовне не види", !mozeDaVidiBrojUpisanih(skolaRedovni));
  proveri("налог школе за ванредне не види", !mozeDaVidiBrojUpisanih(skolaVanredni));
  proveri("без налога не види", !mozeDaVidiBrojUpisanih(undefined));

  console.log("\n=== Управа ради тачно свој посао ===");
  proveri(
    "уноси уплате, али не дира ученике ни исплате менаџеру",
    mozeDaUnosiUplate(uprava) &&
      !mozeDaMenjaUcenike(uprava) &&
      !mozeDaMenjaUplate(uprava) &&
      !mozeDaVodiIsplateMenadzeru(uprava)
  );

  console.log(
    greske === 0
      ? `\nРЕЗУЛТАТ: свих ${ukupno} провера прошло\n`
      : `\nРЕЗУЛТАТ: ${greske} од ${ukupno} провера НИЈЕ прошло\n`
  );
  process.exit(greske === 0 ? 0 : 1);
}

main();
