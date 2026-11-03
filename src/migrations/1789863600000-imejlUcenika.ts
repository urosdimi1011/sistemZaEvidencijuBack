import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Imejl učenika.
 *
 * Polje je OPCIONO i ostaje prazno za sve zatečene učenike — njih ima
 * mnogo i imejl im nije uziman pri upisu. Zato kolona dozvoljava NULL i
 * nema podrazumevanu vrednost: prazno znači "nije unet", a ne "nema ga".
 *
 * Dužina 254 je najveća dužina imejl adrese po standardu.
 */
export class ImejlUcenika1789863600000 implements MigrationInterface {
  name = "ImejlUcenika1789863600000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "student" ADD "email" character varying(254)`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "student" DROP COLUMN "email"`);
  }
}
