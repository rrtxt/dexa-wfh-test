import { MigrationInterface, QueryRunner } from "typeorm";

export class Init1797341267367 implements MigrationInterface {
    name = 'Init1797341267367'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE \`users\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`employeeId\` int NULL,
                \`email\` varchar(100) NOT NULL,
                \`passwordHash\` varchar(255) NOT NULL,
                \`role\` enum ('EMPLOYEE', 'ADMIN') NOT NULL DEFAULT 'EMPLOYEE',
                \`isActive\` tinyint NOT NULL DEFAULT 1,
                \`mustChangePassword\` tinyint NOT NULL DEFAULT 0,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                UNIQUE INDEX \`IDX_a7191f881489123fab6c8e5273\` (\`employeeId\`),
                UNIQUE INDEX \`IDX_97672ac88f789774dd47f7c8be\` (\`email\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
        await queryRunner.query(`
            CREATE TABLE \`refresh_tokens\` (
                \`id\` varchar(128) NOT NULL,
                \`familyId\` varchar(64) NOT NULL,
                \`userId\` varchar(64) NOT NULL,
                \`createdAt\` datetime(3) NOT NULL,
                \`expiresAt\` datetime(3) NOT NULL,
                \`familyExpiresAt\` datetime(3) NOT NULL,
                \`usedAt\` datetime(3) NULL,
                \`claims\` json NULL,
                INDEX \`IDX_40e9a8b923a1b3fb4429a5c624\` (\`familyId\`),
                INDEX \`IDX_610102b60fea1455310ccd299d\` (\`userId\`),
                INDEX \`IDX_a738496a098f7f00924f96acea\` (\`familyExpiresAt\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
        await queryRunner.query(`
            CREATE TABLE \`revoked_token_families\` (
                \`familyId\` varchar(64) NOT NULL,
                \`revokedAt\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
                PRIMARY KEY (\`familyId\`)
            ) ENGINE = InnoDB
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP TABLE \`revoked_token_families\`
        `);
        await queryRunner.query(`
            DROP INDEX \`IDX_a738496a098f7f00924f96acea\` ON \`refresh_tokens\`
        `);
        await queryRunner.query(`
            DROP INDEX \`IDX_610102b60fea1455310ccd299d\` ON \`refresh_tokens\`
        `);
        await queryRunner.query(`
            DROP INDEX \`IDX_40e9a8b923a1b3fb4429a5c624\` ON \`refresh_tokens\`
        `);
        await queryRunner.query(`
            DROP TABLE \`refresh_tokens\`
        `);
        await queryRunner.query(`
            DROP INDEX \`IDX_97672ac88f789774dd47f7c8be\` ON \`users\`
        `);
        await queryRunner.query(`
            DROP INDEX \`IDX_a7191f881489123fab6c8e5273\` ON \`users\`
        `);
        await queryRunner.query(`
            DROP TABLE \`users\`
        `);
    }

}
