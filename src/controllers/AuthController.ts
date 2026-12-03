
import express, { Request, Response } from "express";
import { AuthService } from "../services/AuthService";
import * as yup from "yup";
import { User } from "../entity/Users";
import { AppDataSource } from "../data-source";
import crypto from "crypto";
import bcrypt from "bcrypt";
import nodemailer from "nodemailer";

const Router = express.Router();

// ==========================================
// ROTA DE LOGIN
// POST /auth
// ==========================================

Router.post("/", async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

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

        const authService = new AuthService();

        const userData = await authService.login(
            email.trim(),
            password
        );

        return res.status(200).json({
            message: "Usuário autenticado com sucesso.",
            user: userData,
        });

    } catch (error: unknown) {
        console.error("Erro ao autenticar usuário:", error);

        return res.status(401).json({
            message: "Email ou senha incorretos.",
        });
    }
});

// ==========================================
// ROTA DE RECUPERAÇÃO DE SENHA
// POST /auth/recover-password
// ==========================================

Router.post("/recover-password", async (req: Request, res: Response) => {
    try {
        const schema = yup.object({
            urlRecoverPassword: yup.string()
                .matches(
                    /^https?:\/\/.+/i,
                    "Informe uma URL válida começando com http:// ou https://."
                )
                .required(
                    "A URL para recuperação de senha é obrigatória."
                ),

            email: yup.string()
                .trim()
                .email("O email deve ser válido.")
                .required("O email é obrigatório."),
        });

        const validatedData = await schema.validate(req.body, {
            abortEarly: false,
            stripUnknown: true,
        });

        const userRepository = AppDataSource.getRepository(User);

        // Buscar usuário pelo email
        const user = await userRepository.findOneBy({
            email: validatedData.email,
        });

        if (!user) {
            return res.status(404).json({
                message: "Usuário não encontrado.",
            });
        }

        // Gerar token seguro de 64 caracteres
        const token = crypto.randomBytes(32).toString("hex");

        // Salvar token no banco
        user.recoverPassword = token;

        await userRepository.save(user);

        // Montar link de recuperação
        const recoveryUrl = new URL(
            validatedData.urlRecoverPassword
        );

        recoveryUrl.searchParams.set("email", user.email);
        recoveryUrl.searchParams.set("key", token);

        // Configurar SMTP do Mailtrap
        const transport = nodemailer.createTransport({
            host: process.env.EMAIL_HOST,
            port: Number(process.env.EMAIL_PORT),
            secure: false,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS,
            },
        });

        // Conteúdo do email
        const message = {
            from: process.env.EMAIL_FROM,
            to: user.email,
            subject: "Recuperação de Senha",

            text: `Olá ${user.name},

Recebemos uma solicitação para redefinir sua senha.

Clique no link abaixo para redefinir sua senha:

${recoveryUrl.toString()}

Se você não solicitou essa alteração, ignore este email.

Atenciosamente,
Equipe da API`,

            html: `
                <h2>Recuperação de Senha</h2>

                <p>Olá ${user.name},</p>

                <p>Recebemos uma solicitação para redefinir sua senha.</p>

                <p>Clique no link abaixo para redefinir sua senha:</p>

                <a href="${recoveryUrl.toString()}">
                    Redefinir minha senha
                </a>

                <p>Se você não solicitou essa alteração, ignore este email.</p>

                <p>Atenciosamente,<br>Equipe da API</p>
            `,
        };

        // Enviar email
        await transport.sendMail(message);

        return res.status(200).json({
            message:
                "Email de recuperação de senha enviado com sucesso. Verifique sua caixa de entrada.",
        });

    } catch (error: unknown) {
        if (error instanceof yup.ValidationError) {
            return res.status(400).json({
                message: error.errors,
            });
        }

        console.error("Erro na recuperação de senha:", error);

        return res.status(500).json({
            message: "Erro ao solicitar recuperação de senha.",
        });
    }
});

// ==========================================
// ROTA DE REDEFINIÇÃO DE SENHA
// POST /auth/reset-password
// ==========================================

Router.post("/reset-password", async (req: Request, res: Response) => {
    try {
        const schema = yup.object({
            email: yup.string()
                .trim()
                .email("Informe um email válido.")
                .required("O email é obrigatório."),

            key: yup.string()
                .length(64, "Token de recuperação inválido.")
                .required("O token de recuperação é obrigatório."),

            newPassword: yup.string()
                .min(
                    6,
                    "A senha deve possuir pelo menos 6 caracteres."
                )
                .required("A nova senha é obrigatória."),
        });

        const validatedData = await schema.validate(req.body, {
            abortEarly: false,
            stripUnknown: true,
        });

        const userRepository = AppDataSource.getRepository(User);

        // Buscar usuário pelo email e token
        const user = await userRepository.findOneBy({
            email: validatedData.email,
            recoverPassword: validatedData.key,
        });

        if (!user) {
            return res.status(400).json({
                message: "Token inválido ou usuário não encontrado.",
            });
        }

        // Criptografar nova senha
        user.password = await bcrypt.hash(
            validatedData.newPassword,
            10
        );

        // Invalidar token após utilização
        user.recoverPassword = null;

        // Salvar alterações
        await userRepository.save(user);

        return res.status(200).json({
            message: "Senha redefinida com sucesso.",
        });

    } catch (error: unknown) {
        if (error instanceof yup.ValidationError) {
            return res.status(400).json({
                message: error.errors,
            });
        }

        console.error("Erro ao redefinir senha:", error);

        return res.status(500).json({
            message: "Erro ao redefinir senha.",
        });
    }
});

export default Router;
