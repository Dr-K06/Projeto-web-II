
import express, { Request, Response } from "express";
import { AuthService } from "../services/AuthService";

const Router = express.Router();

// ROTA DE LOGIN
Router.post("/", async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        // Validar os campos obrigatórios
        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: "Email e senha são obrigatórios.",
            });
        }

        // Criar serviço de autenticação
        const authService = new AuthService();

        // Realizar autenticação
        const userData = await authService.login(
            email.trim(),
            password
        );

        // Retornar dados do usuário e token
        return res.status(200).json({
            message: "Usuário autenticado com sucesso.",
            user: userData,
        });

    } catch (error: unknown) {
        console.error("Erro ao autenticar usuário:", error);

        // Tratar erros de autenticação
        if (error instanceof Error) {
            return res.status(401).json({
                message: error.message,
            });
        }

        return res.status(401).json({
            message: "Email ou senha incorretos.",
        });
    }
});

export default Router;
