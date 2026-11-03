/**
 * Slanje mejla.
 *
 * Podešavanje ide kroz env, da lozinka naloga ne stoji u kodu:
 *   MAIL_HOST      npr. smtp.gmail.com
 *   MAIL_PORT      465 (SSL) ili 587 (STARTTLS)
 *   MAIL_USER      nalog sa kog se šalje
 *   MAIL_PASSWORD  lozinka naloga (kod Gmaila "app password", ne obična)
 *   MAIL_FROM      ime i adresa pošiljaoca, npr. 'Школа Доситеј <...>'
 *                  — ako se izostavi, uzima se MAIL_USER
 *
 * Ako podešavanja nema, slanje se NE pokušava nego se vraća jasna
 * poruka. Bolje nego da zaposleni vidi "успешно послато", a pismo нигде
 * није отишло.
 */
import nodemailer, { Transporter } from "nodemailer";

export interface PodesavanjaMejla {
  host: string;
  port: number;
  user: string;
  password: string;
  from: string;
}

export class MejlNijePodesen extends Error {
  constructor(poruka: string) {
    super(poruka);
    this.name = "MejlNijePodesen";
  }
}

/** Čita podešavanja iz env; vraća null ako nisu kompletna. */
export function podesavanjaMejla(
  env: NodeJS.ProcessEnv = process.env
): PodesavanjaMejla | null {
  const host = env.MAIL_HOST?.trim();
  const user = env.MAIL_USER?.trim();
  const password = env.MAIL_PASSWORD;
  const port = Number(env.MAIL_PORT);

  if (!host || !user || !password) return null;
  if (!Number.isInteger(port) || port <= 0 || port > 65535) return null;

  return {
    host,
    port,
    user,
    password,
    from: env.MAIL_FROM?.trim() || user,
  };
}

/** Šta nedostaje u podešavanju — za poruku administratoru. */
export function staNedostajeZaMejl(
  env: NodeJS.ProcessEnv = process.env
): string[] {
  const nedostaje: string[] = [];
  if (!env.MAIL_HOST?.trim()) nedostaje.push("MAIL_HOST");
  if (!Number.isInteger(Number(env.MAIL_PORT))) nedostaje.push("MAIL_PORT");
  if (!env.MAIL_USER?.trim()) nedostaje.push("MAIL_USER");
  if (!env.MAIL_PASSWORD) nedostaje.push("MAIL_PASSWORD");
  return nedostaje;
}

let transporter: Transporter | null = null;
let zaKojaPodesavanja = "";

/** Veza se pravi jednom i čuva, da se ne otvara nova za svaki mejl. */
function uzmiTransporter(p: PodesavanjaMejla): Transporter {
  const otisak = `${p.host}:${p.port}:${p.user}`;
  if (transporter && zaKojaPodesavanja === otisak) return transporter;

  transporter = nodemailer.createTransport({
    host: p.host,
    port: p.port,
    // 465 je SSL od prvog bajta, 587 kreće nešifrovano pa podigne TLS
    secure: p.port === 465,
    auth: { user: p.user, pass: p.password },
  });
  zaKojaPodesavanja = otisak;
  return transporter;
}

export interface MejlZaSlanje {
  za: string;
  naslov: string;
  telo: string;
}

/**
 * Šalje jedan mejl kao običan tekst.
 *
 * Baca `MejlNijePodesen` ako env nije popunjen — ruta to razlikuje od
 * greške u slanju i vraća drugačiju poruku.
 */
export async function posaljiMejl({
  za,
  naslov,
  telo,
}: MejlZaSlanje): Promise<{ messageId: string }> {
  const podesavanja = podesavanjaMejla();
  if (!podesavanja) {
    throw new MejlNijePodesen(
      `Слање мејлова није подешено на серверу (недостаје: ${staNedostajeZaMejl().join(
        ", "
      )})`
    );
  }

  const info = await uzmiTransporter(podesavanja).sendMail({
    from: podesavanja.from,
    to: za,
    subject: naslov,
    // Pismo je običan tekst; HTML se ne šalje da se prelomi ne bi
    // razlikovali od onoga što je zaposleni video u nacrtu
    text: telo,
  });

  return { messageId: info.messageId };
}

/** Provera veze sa serverom za poštu, bez slanja pisma. */
export async function proveriVezuSaPostom(): Promise<void> {
  const podesavanja = podesavanjaMejla();
  if (!podesavanja) {
    throw new MejlNijePodesen(
      `Слање мејлова није подешено (недостаје: ${staNedostajeZaMejl().join(", ")})`
    );
  }
  await uzmiTransporter(podesavanja).verify();
}
