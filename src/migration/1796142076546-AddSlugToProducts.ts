
import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddSlugToProducts1796142076546 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {

        // Criar a coluna temporariamente permitindo valores nulos
        await queryRunner.addColumn(
            "products",
            new TableColumn({
                name: "slug",
                type: "varchar",
                length: "255",
                isNullable: true,
            })
        );

        // Gerar slugs únicos para os produtos que já existem
        await queryRunner.query(`
            UPDATE products
            SET slug = CONCAT(
                LOWER(REPLACE(name, ' ', '-')),
                '-',
                id
            )
        `);

        // Tornar a coluna obrigatória e única
        await queryRunner.changeColumn(
            "products",
            "slug",
            new TableColumn({
                name: "slug",
                type: "varchar",
                length: "255",
                isNullable: false,
                isUnique: true,
            })
        );

        // Posicionar slug depois da coluna name
        await queryRunner.query(
            "ALTER TABLE products MODIFY COLUMN slug VARCHAR(255) NOT NULL AFTER name"
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn("products", "slug");
    }
}
