
import express, { Request, Response } from "express";
import { AuthService } from "../services/AuthService";
import * as yup from "yup";
import { User } from "../entity/Users";
import { AppDataSource } from "../data-source";
import crypto from "crypto";
import bcrypt from "bcrypt";
import nodemailer from "nodemailer";
import { verifyToken } from "../middlewares/authMiddleware";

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
// ROTA DE VALIDAÇÃO DO TOKEN JWT
// GET /auth/validate-token
// ==========================================

Router.get(
    "/validate-token",
    verifyToken,
    async (req: Request, res: Response) => {
        return res.status(200).json({
            message: "Token válido!",
            userId: (req as any).user.id,
        });
    }
);

// ==========================================
// ROTA DE CADASTRO DE USUÁRIO
// POST /auth/new-users
// ==========================================

Router.post("/new-users", async (req: Request, res: Response) => {
    try {
        const data = req.body;

        // Validar os dados utilizando o Yup
        const schema = yup.object().shape({
            name: yup
                .string()
                .required("O campo nome é obrigatório")
                .min(3, "O campo nome deve ter no mínimo 3 caracteres"),

            email: yup
                .string()
                .email("E-mail inválido")
                .required("O campo e-mail é obrigatório"),

            password: yup
                .string()
                .required("O campo senha é obrigatório")
                .min(6, "O campo senha deve ter no mínimo 6 caracteres"),

            situation: yup
                .number()
                .required("O campo situação é obrigatório"),
        });

        const validatedData = await schema.validate(data, {
            abortEarly: false,
            stripUnknown: true,
        });

        // Criar o repositório de usuários
        const userRepository = AppDataSource.getRepository(User);

        // Verificar se já existe usuário com o mesmo e-mail
        const existingUser = await userRepository.findOne({
            where: {
                email: validatedData.email,
            },
        });

        if (existingUser) {
            return res.status(400).json({
                message: "Já existe um usuário cadastrado com esse e-mail",
            });
        }

        // Criptografar a senha
        const hashedPassword = await bcrypt.hash(
            validatedData.password,
            10
        );

        // Criar o novo usuário
        const newUser = userRepository.create({
            name: validatedData.name,
            email: validatedData.email,
            password: hashedPassword,
            situation: {
                id: validatedData.situation,
            } as any,
        });

        // Salvar no banco de dados
        const savedUser = await userRepository.save(newUser);

        // Não retornar a senha nem a chave de recuperação
        const {
            password,
            recoverPassword,
            ...userWithoutPassword
        } = savedUser;

        return res.status(201).json({
            message: "Usuário cadastrado com sucesso",
            user: userWithoutPassword,
        });

    } catch (error: unknown) {
        if (error instanceof yup.ValidationError) {
            return res.status(400).json({
                message: error.errors,
            });
        }

        console.error("Erro ao cadastrar usuário:", error);

        return res.status(500).json({
            message: "Erro ao cadastrar usuário",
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

// ==========================================
// ROTA DE VALIDAÇÃO DA CHAVE DE RECUPERAÇÃO
// POST /auth/validate-recover-password
// ==========================================

Router.post(
    "/validate-recover-password",
    async (req: Request, res: Response) => {
        try {
            const schema = yup.object({
                recoverPassword: yup.string()
                    .length(
                        64,
                        "A chave de recuperação deve possuir 64 caracteres."
                    )
                    .required(
                        "A chave de recuperação é obrigatória."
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

            const user = await userRepository.findOneBy({
                email: validatedData.email,
                recoverPassword: validatedData.recoverPassword,
            });

            if (!user) {
                return res.status(400).json({
                    message: "A chave de recuperação de senha é inválida.",
                });
            }

            return res.status(200).json({
                message: "A chave de recuperação de senha é válida.",
            });

        } catch (error: unknown) {
            if (error instanceof yup.ValidationError) {
                return res.status(400).json({
                    message: error.errors,
                });
            }

            console.error(
                "Erro ao validar chave de recuperação:",
                error
            );

            return res.status(500).json({
                message: "Erro ao validar chave de recuperação de senha.",
            });
        }
    }
);

// ==========================================
// ROTA PARA ATUALIZAR A SENHA
// PUT /auth/update-password
// ==========================================

/*
Dados enviados no Postman:

{
    "recoverPassword": "chave-recuperar-senha",
    "email": "carlos.eduardo@example.com",
    "password": "123456"
}
*/

Router.put("/update-password", async (req: Request, res: Response) => {
    try {
        const data = req.body;

        // Validar os dados utilizando o Yup
        const schema = yup.object().shape({
            recoverPassword: yup.string()
                .required("A chave é obrigatória."),

            email: yup.string()
                .trim()
                .email("E-mail inválido.")
                .required("O campo e-mail é obrigatório."),

            password: yup.string()
                .min(
                    6,
                    "A senha deve possuir pelo menos 6 caracteres."
                )
                .required("O campo senha é obrigatório."),
        });

        const validatedData = await schema.validate(data, {
            abortEarly: false,
            stripUnknown: true,
        });

        // Criar o repositório de usuários
        const userRepository = AppDataSource.getRepository(User);

        // Recuperar o usuário pelo e-mail e pela chave
        const user = await userRepository.findOneBy({
            email: validatedData.email,
            recoverPassword: validatedData.recoverPassword,
        });

        if (!user) {
            return res.status(404).json({
                message: "A chave de recuperação de senha é inválida.",
            });
        }

        // Criptografar a nova senha
        user.password = await bcrypt.hash(
            validatedData.password,
            10
        );

        // Invalidar a chave de recuperação
        user.recoverPassword = null;

        // Salvar as alterações no banco de dados
        await userRepository.save(user);

        return res.status(200).json({
            message: "Senha atualizada com sucesso.",
        });

    } catch (error: unknown) {
        if (error instanceof yup.ValidationError) {
            return res.status(400).json({
                message: error.errors,
            });
        }

        console.error("Erro ao atualizar senha:", error);

        return res.status(500).json({
            message: "Erro ao atualizar a senha.",
        });
    }
});

export default Router;
