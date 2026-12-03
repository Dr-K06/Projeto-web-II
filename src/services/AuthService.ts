
import { AppDataSource } from "../data-source";
import { User } from "../entity/Users";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();

export class AuthService {
    private userRepository = AppDataSource.getRepository(User);

    /**
     * Realiza a autenticação do usuário.
     * @param email Email do usuário.
     * @param password Senha informada.
     * @returns Dados do usuário e token JWT.
     * @throws Erro quando as credenciais são inválidas.
     */
    async login(
        email: string,
        password: string
    ): Promise<{
        id: number;
        name: string;
        email: string;
        token: string;
    }> {

        // Buscar usuário pelo email
        const user = await this.userRepository.findOne({
            where: { email },
        });

        if (!user) {
            throw new Error("Usuário ou senha incorretos");
        }

        // Comparar senha informada com a senha criptografada
        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            throw new Error("Usuário ou senha incorretos");
        }

        // Verificar a chave JWT
        const secret = process.env.JWT_SECRET;

        if (!secret) {
            throw new Error("JWT_SECRET não configurado no .env");
        }

        // Gerar token JWT
        const token = jwt.sign(
            {
                sub: user.id,
                email: user.email,
            },
            secret,
            {
                expiresIn: "1h",
            }
        );

        // Retornar dados sem expor a senha
        return {
            id: user.id,
            name: user.name,
            email: user.email,
            token,
        };
    }
}
