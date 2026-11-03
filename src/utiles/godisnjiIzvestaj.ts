/**
 * Godišnji izveštaj: jedan red po školi + zbirni red.
 *
 * Ceo izveštaj se vodi po JEDNOJ osnovi: učenici UPISANI u toj školskoj
 * godini (generacija). Sve kolone u redu govore o istim učenicima, pa se
 * zbirovi mogu proveriti sabiranjem.
 *
 * Ranije je red mešao dve osnove — broj upisanih je bio vezan za
 * generaciju, a uplate i isplate za novac koji se kretao u periodu (od
 * bilo kog učenika, i iz ranijih godina). Zato se ništa nije slagalo.
 *
 * Svaka mera se vodi ODVOJENO za redovne i vanredne, uz ukupno. Jedan
 * broj za oba tipa nije govorio ništa, jer se te dve grupe naplaćuju
 * drugačije. Literatura je izuzetak — nju redovni nemaju, pa stoji samo
 * ukupno.
 *
 * Izdvojeno iz rute da bi moglo da se proveri testom:
 * `npm run test:izvestaj` računa isto preko petlje po učenicima i
 * poredi sa ovim, red po red.
 */
import { Repository } from "typeorm";
import { Student } from "../entity/Student";
import { Payment } from "../entity/Payment";
import { ManagerPayment } from "../entity/ManagerPayment";
import { School } from "../entity/School";
import { getSchoolYearRange } from "./schoolYear";

/** Jedna grupa brojeva — za redovne, za vanredne, ili ukupno. */
export interface MereIzvestaja {
  brojUpisanih: number;
  zaduzeno: number;
  naplaceno: number;
  brojUplata: number;
  preostaloZaNaplatu: number;
  isplacenoMenadzerima: number;
  brojIsplata: number;
  neto: number;
  literaturaNaplacena: number;
  brojNaplacenihLiteratura: number;
}

/**
 * Red izveštaja: ukupne mere stoje na vrhu (kao i do sada, da se ništa
 * zatečeno ne lomi), a razrada po tipu u `redovni` i `vandredni`.
 */
export interface RedIzvestaja extends MereIzvestaja {
  schoolId: number;
  schoolName: string;
  redovni: MereIzvestaja;
  vandredni: MereIzvestaja;
  /** Učenici kojima vrsta upisa nije uneta; ulaze samo u ukupno. */
  bezTipa: MereIzvestaja;
}

export interface ZbirIzvestaja extends MereIzvestaja {
  redovni: MereIzvestaja;
  vandredni: MereIzvestaja;
  bezTipa: MereIzvestaja;
}

export interface Izvestaj {
  schools: RedIzvestaja[];
  ukupno: ZbirIzvestaja;
  /** true kad postoji bar jedan učenik bez unete vrste upisa */
  imaBezTipa: boolean;
}

export interface RepozitorijumiIzvestaja {
  studentRepo: Repository<Student>;
  paymentRepo: Repository<Payment>;
  managerPaymentRepo: Repository<ManagerPayment>;
  schoolRepo: Repository<School>;
}

/** Ključevi pod kojima se vodi razrada. */
const TIPOVI = ["redovni", "vandredni", "bezTipa"] as const;
type Tip = (typeof TIPOVI)[number];

/** Vrednost iz baze u ključ razrade; prazno je "bezTipa". */
function uTip(vrednost: unknown): Tip {
  return vrednost === "redovni" || vrednost === "vandredni"
    ? vrednost
    : "bezTipa";
}

function novac(x: number): number {
  return parseFloat(x.toFixed(2));
}

function prazneMere(): MereIzvestaja {
  return {
    brojUpisanih: 0,
    zaduzeno: 0,
    naplaceno: 0,
    brojUplata: 0,
    preostaloZaNaplatu: 0,
    isplacenoMenadzerima: 0,
    brojIsplata: 0,
    neto: 0,
    literaturaNaplacena: 0,
    brojNaplacenihLiteratura: 0,
  };
}

/** Sabira više grupa u jednu; sva polja se prosto sabiraju. */
function saberiMere(delovi: MereIzvestaja[]): MereIzvestaja {
  const zbir = prazneMere();
  for (const d of delovi) {
    for (const kljuc of Object.keys(zbir) as (keyof MereIzvestaja)[]) {
      zbir[kljuc] += Number(d[kljuc] || 0);
    }
  }
  for (const kljuc of ["zaduzeno", "naplaceno", "preostaloZaNaplatu",
    "isplacenoMenadzerima", "neto"] as (keyof MereIzvestaja)[]) {
    zbir[kljuc] = novac(zbir[kljuc]);
  }
  return zbir;
}

export async function napraviGodisnjiIzvestaj(
  repos: RepozitorijumiIzvestaja,
  schoolYearStart: number
): Promise<Izvestaj> {
  const { studentRepo, paymentRepo, managerPaymentRepo, schoolRepo } = repos;
  const { start: od, end: doDatum } = getSchoolYearRange(schoolYearStart);

  // Koliko je učenika upisano i koliko su ukupno zaduženi
  const upisani = await studentRepo
    .createQueryBuilder("s")
    .leftJoin("s.occupation", "o")
    .leftJoin("o.school", "sc")
    .select("sc.id", "schoolId")
    .addSelect("s.type", "tip")
    .addSelect("COUNT(s.id)", "broj")
    .addSelect("SUM(s.cenaSkolarine)", "zaduzeno")
    .where("s.createdAt BETWEEN :od AND :doDatum", { od, doDatum })
    .groupBy("sc.id")
    .addGroupBy("s.type")
    .getRawMany();

  // Koliko je ta generacija do sada uplatila (bez obzira kada je uplaćeno)
  const naplaceno = await paymentRepo
    .createQueryBuilder("p")
    .leftJoin("p.student", "s")
    .leftJoin("s.occupation", "o")
    .leftJoin("o.school", "sc")
    .select("sc.id", "schoolId")
    .addSelect("s.type", "tip")
    .addSelect("SUM(p.amount)", "iznos")
    .addSelect("COUNT(p.id)", "broj")
    .where("s.createdAt BETWEEN :od AND :doDatum", { od, doDatum })
    .groupBy("sc.id")
    .addGroupBy("s.type")
    .getRawMany();

  // Koliko je menadžerima isplaćeno za tu generaciju
  const isplate = await managerPaymentRepo
    .createQueryBuilder("mp")
    .leftJoin("mp.student", "s")
    .leftJoin("s.occupation", "o")
    .leftJoin("o.school", "sc")
    .select("sc.id", "schoolId")
    .addSelect("s.type", "tip")
    .addSelect("SUM(mp.amount)", "iznos")
    .addSelect("COUNT(mp.id)", "broj")
    .where("s.createdAt BETWEEN :od AND :doDatum", { od, doDatum })
    .groupBy("sc.id")
    .addGroupBy("s.type")
    .getRawMany();

  // Literatura te generacije — naplaćuje se odvojeno i NE ulazi u
  // školarinu, pa ni u neto. Stoji samo kao podatak.
  const literatura = await studentRepo
    .createQueryBuilder("s")
    .leftJoin("s.occupation", "o")
    .leftJoin("o.school", "sc")
    .select("sc.id", "schoolId")
    .addSelect("s.type", "tip")
    .addSelect("SUM(s.literature)", "iznos")
    .addSelect("COUNT(s.id)", "broj")
    .where("s.createdAt BETWEEN :od AND :doDatum", { od, doDatum })
    .andWhere("s.literaturePaidAt IS NOT NULL")
    .groupBy("sc.id")
    .addGroupBy("s.type")
    .getRawMany();

  const nadji = (niz: any[], schoolId: number | null, tip: Tip) =>
    niz.find(
      (r) =>
        (schoolId === null
          ? r.schoolId === null
          : Number(r.schoolId) === schoolId) && uTip(r.tip) === tip
    );

  /** Mere jedne škole za jedan tip učenika. */
  const mereZaTip = (kljuc: number | null, tip: Tip): MereIzvestaja => {
    const up = nadji(upisani, kljuc, tip);
    const np = nadji(naplaceno, kljuc, tip);
    const i = nadji(isplate, kljuc, tip);
    const l = nadji(literatura, kljuc, tip);

    const zaduzeno = Number(up?.zaduzeno || 0);
    const naplacenoIznos = Number(np?.iznos || 0);
    const isplacenoIznos = Number(i?.iznos || 0);

    return {
      brojUpisanih: Number(up?.broj || 0),
      zaduzeno: novac(zaduzeno),
      naplaceno: novac(naplacenoIznos),
      brojUplata: Number(np?.broj || 0),
      // Preplata jednog tipa ne sme da прикрије dug drugog, pa se
      // "за наплату" рачуна унутар типа, а укупно је њихов збир
      preostaloZaNaplatu: novac(Math.max(0, zaduzeno - naplacenoIznos)),
      isplacenoMenadzerima: novac(isplacenoIznos),
      brojIsplata: Number(i?.broj || 0),
      // Novac koji ostaje školi (za plate profesora)
      neto: novac(naplacenoIznos - isplacenoIznos),
      literaturaNaplacena: Number(l?.iznos || 0),
      brojNaplacenihLiteratura: Number(l?.broj || 0),
    };
  };

  const napraviRed = (
    schoolId: number,
    schoolName: string,
    kljuc: number | null
  ): RedIzvestaja => {
    const redovni = mereZaTip(kljuc, "redovni");
    const vandredni = mereZaTip(kljuc, "vandredni");
    const bezTipa = mereZaTip(kljuc, "bezTipa");

    return {
      schoolId,
      schoolName,
      ...saberiMere([redovni, vandredni, bezTipa]),
      redovni,
      vandredni,
      bezTipa,
    };
  };

  const schools = await schoolRepo.find({ order: { name: "ASC" } });
  const redovi = schools.map((school) =>
    napraviRed(school.id, school.name, school.id)
  );

  // Učenik bez dodeljenog zanimanja (ili zanimanja bez škole) ne upada ni
  // u jedan red iznad, pa bi se tiho izgubio iz izveštaja i zbir se ne bi
  // slagao sa stvarnim brojem upisanih. Zato dobija svoj red.
  const bezSkole = TIPOVI.map((t) => nadji(upisani, null, t)).filter(Boolean);
  if (bezSkole.some((r) => Number(r.broj) > 0)) {
    redovi.push(napraviRed(0, "Без додељене школе", null));
  }

  // Zbirni red je prost zbir kolona iz tabele — gornja kartica i donja
  // tabela su time po definiciji usklađene.
  const ukupnoRedovni = saberiMere(redovi.map((r) => r.redovni));
  const ukupnoVandredni = saberiMere(redovi.map((r) => r.vandredni));
  const ukupnoBezTipa = saberiMere(redovi.map((r) => r.bezTipa));

  return {
    schools: redovi,
    ukupno: {
      ...saberiMere([ukupnoRedovni, ukupnoVandredni, ukupnoBezTipa]),
      redovni: ukupnoRedovni,
      vandredni: ukupnoVandredni,
      bezTipa: ukupnoBezTipa,
    },
    imaBezTipa: ukupnoBezTipa.brojUpisanih > 0,
  };
}
