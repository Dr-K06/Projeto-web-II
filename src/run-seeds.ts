
import { AppDataSource } from "./data-source";

import CreateSituationsSeeds from "./seeds/CreateSituationsSeeds";
import CreateProductCategoriesSeeds from "./seeds/CreateProductCategoriesSeeds";
import CreateProductSituationsSeeds from "./seeds/CreateProductSituationsSeeds";
import CreateUsersSeed from "./seeds/CreateUsersSeed";
import CreateProductsSeeds from "./seeds/CreateProductsSeeds";

const runSeeds = async (): Promise<void> => {
    console.log("Iniciando a execução das seeds...");

    try {
        await AppDataSource.initialize();

        console.log("Conexão com o banco estabelecida!");

        // Seed de situações dos usuários
        await new CreateSituationsSeeds().run(AppDataSource);

        // Seed de categorias de produtos
        await new CreateProductCategoriesSeeds().run(AppDataSource);

        // Seed de situações dos produtos
        await new CreateProductSituationsSeeds().run(AppDataSource);

        // Seed de usuários
        await new CreateUsersSeed().run(AppDataSource);

        // Seed de produtos
        await new CreateProductsSeeds().run(AppDataSource);

        console.log("Todas as seeds foram executadas com sucesso!");

    } catch (error) {
        console.error("Erro ao executar as seeds:", error);
        process.exitCode = 1;

    } finally {
        if (AppDataSource.isInitialized) {
            await AppDataSource.destroy();
            console.log("Conexão encerrada.");
        }
    }
};

runSeeds();
