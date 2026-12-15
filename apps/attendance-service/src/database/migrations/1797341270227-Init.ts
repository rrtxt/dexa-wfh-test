import { MigrationInterface, QueryRunner } from "typeorm";

export class Init1797341270227 implements MigrationInterface {
    name = 'Init1797341270227'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE \`attendances\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`employeeId\` int NOT NULL,
                \`workDate\` date NOT NULL,
                \`attendAt\` datetime(3) NOT NULL,
                \`photoKey\` text NOT NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                INDEX \`IDX_4a9f77d05b9c764ff1053401cd\` (\`employeeId\`),
                UNIQUE INDEX \`uq_attendance_emnployee_day\` (\`employeeId\`, \`workDate\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP INDEX \`uq_attendance_emnployee_day\` ON \`attendances\`
        `);
        await queryRunner.query(`
            DROP INDEX \`IDX_4a9f77d05b9c764ff1053401cd\` ON \`attendances\`
        `);
        await queryRunner.query(`
            DROP TABLE \`attendances\`
        `);
    }

}
