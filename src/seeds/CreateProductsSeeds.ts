
import { DataSource } from "typeorm";
import { Product } from "../entity/Products";
import { ProductCategory } from "../entity/ProductCategories";
import { ProductSituation } from "../entity/ProductSituations";

export default class CreateProductsSeeds {
    public async run(dataSource: DataSource): Promise<void> {
        console.log("Iniciando Seeds de produtos...");

        const productRepository = dataSource.getRepository(Product);
        const categoryRepository = dataSource.getRepository(ProductCategory);
        const situationRepository = dataSource.getRepository(ProductSituation);

        // Buscar categoria
        const category = await categoryRepository.findOneBy({
            name: "Eletrônicos",
        });

        // Buscar situação
        const situation = await situationRepository.findOneBy({
            name: "Disponível",
        });

        if (!category) {
            throw new Error(
                "Categoria Eletrônicos não encontrada. Execute primeiro a seed de categorias."
            );
        }

        if (!situation) {
            throw new Error(
                "Situação Disponível não encontrada. Execute primeiro a seed de situações dos produtos."
            );
        }

        // Produtos iniciais
        const products = [
            {
                name: "Notebook",
                slug: "notebook",
                productCategory: category,
                productSituation: situation,
            },
            {
                name: "Mouse",
                slug: "mouse",
                productCategory: category,
                productSituation: situation,
            },
            {
                name: "Teclado",
                slug: "teclado",
                productCategory: category,
                productSituation: situation,
            },
        ];

        // Cadastrar produtos sem duplicar registros
        for (const item of products) {
            const existing = await productRepository.findOne({
                where: { slug: item.slug },
            });

            if (!existing) {
                const product = productRepository.create(item);

                await productRepository.save(product);

                console.log(`Produto criado: ${item.name}`);
            } else {
                console.log(`Produto já existe: ${item.name}`);
            }
        }

        console.log("Seeds de produtos finalizadas!");
    }
}
