
import "dotenv/config";

import express from "express";
import cors from "cors";
import { AppDataSource } from "./data-source";

import AuthController from "./controllers/AuthController";
import UsersControllers from "./controllers/UsersControllers";
import TestConnectionController from "./controllers/TestConnectionController";
import SituationsController from "./controllers/SituationsController";
import ProductCategoriesController from "./controllers/ProductCategoriesController";
import ProductSituationsController from "./controllers/ProductSituationsController";
import ProductsController from "./controllers/ProductsController";

const app = express();

// Middlewares
app.use(express.json());
app.use(cors());

// Rotas
app.use("/", TestConnectionController);
app.use("/auth", AuthController);
app.use("/", UsersControllers);
app.use("/", SituationsController);
app.use("/", ProductCategoriesController);
app.use("/", ProductSituationsController);
app.use("/", ProductsController);

// Porta do servidor
const PORT = Number(process.env.PORT) || 8080;

// Inicialização do banco e servidor
AppDataSource.initialize()
    .then(() => {
        console.log("Conexão com o banco de dados estabelecida com sucesso!");

        app.listen(PORT, () => {
            console.log(
                `O servidor está em execução na porta ${PORT}: http://localhost:${PORT}`
            );
        });
    })
    .catch((error) => {
        console.error("Erro ao conectar ao banco de dados:", error);
        process.exit(1);
    });
