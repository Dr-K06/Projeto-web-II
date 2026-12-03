import {Request, Response, NextFunction} from "express";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();

//criar uma interface request para receber o id do usuário
interface AuthRequest extends Request {
    user?: { id: number };
}

/** 
* Middleware para validar o token JWT.
* @param req - objeto da requisição HTTP, que contém informações sobre a solicitação do cliente.
* @param res - objeto da resposta HTTP, usado para enviar a resposta de volta ao cliente.
* @param next - função que passa o controle para o próximo middleware na cadeia.  
*/

export function verifyToken(req: AuthRequest, res: Response, next: NextFunction): void {

    // Obter o token do cabeçalho Authorization
    const authHeader = req.headers.authorization;

    //verificar se o cabeçalho Authorization contém o token JWT
    if (!authHeader) {
        res.status(401).json({ message: "Token não fornecido." });
        return;
    }


    //separar o token do prefixo "Bearer "

    const [bearer, token] = authHeader.split(" ");

    //verificar se o token foi fornecido corretamente
    if(!token || bearer.toLowerCase() !== "bearer") {
        res.status(401).json({ message: "Token inválido." });
        return;
    }


    try {

        //verificar e decodificar o token JWT 

        const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { id: number };

        // atribuir o id do usuário autenticado a requisição para o uso posterior
        req.user = { id: decoded.id };

        //passar o controle para a próxima função na rota
        next();

    } catch (error) {
        res.status(401).json({ message: "Token inválido ou expirado." });
        return;

    }

}