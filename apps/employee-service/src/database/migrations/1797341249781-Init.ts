import { MigrationInterface, QueryRunner } from "typeorm";

export class Init1797341249781 implements MigrationInterface {
    name = 'Init1797341249781'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE \`employees\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`nip\` varchar(12) NOT NULL,
                \`fullname\` varchar(100) NOT NULL,
                \`email\` varchar(100) NOT NULL,
                \`phone\` varchar(20) NULL,
                \`position\` varchar(100) NOT NULL,
                \`department\` varchar(100) NOT NULL,
                \`isActive\` tinyint NOT NULL DEFAULT 1,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                UNIQUE INDEX \`IDX_6c89fe49f2d13f97c43774b25e\` (\`nip\`),
                UNIQUE INDEX \`IDX_765bc1ac8967533a04c74a9f6a\` (\`email\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP INDEX \`IDX_765bc1ac8967533a04c74a9f6a\` ON \`employees\`
        `);
        await queryRunner.query(`
            DROP INDEX \`IDX_6c89fe49f2d13f97c43774b25e\` ON \`employees\`
        `);
        await queryRunner.query(`
            DROP TABLE \`employees\`
        `);
    }

}
