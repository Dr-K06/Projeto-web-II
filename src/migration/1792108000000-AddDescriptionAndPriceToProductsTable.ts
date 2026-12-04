
import {
    MigrationInterface,
    QueryRunner,
    TableColumn,
} from "typeorm";

export class AddDescriptionAndPriceToProductsTable1792108000000
    implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Adicionar coluna description
        await queryRunner.addColumn(
            "products",
            new TableColumn({
                name: "description",
                type: "longtext",
                isNullable: true,
            })
        );

        // Adicionar coluna price
        await queryRunner.addColumn(
            "products",
            new TableColumn({
                name: "price",
                type: "decimal",
                precision: 10,
                scale: 2,
                isNullable: true,
            })
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remover coluna price
        await queryRunner.dropColumn("products", "price");

        // Remover coluna description
        await queryRunner.dropColumn("products", "description");
    }
}
