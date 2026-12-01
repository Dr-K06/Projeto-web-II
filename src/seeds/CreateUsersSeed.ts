
import { DataSource } from "typeorm";
import { User } from "../entity/Users";
import { Situation } from "../entity/Situations";
import bcrypt from "bcrypt";

export default class CreateUsersSeed {
    public async run(dataSource: DataSource): Promise<void> {
        console.log("Iniciando a criação das seeds de usuários...");

        const userRepository = dataSource.getRepository(User);
        const situationRepository = dataSource.getRepository(Situation);

        // Buscar situação pelo ID
        const situation = await situationRepository.findOne({
            where: { id: 1 },
        });

        if (!situation) {
            throw new Error(
                "Situação não encontrada. Execute primeiro a seed de situações."
            );
        }

        // Usuários que serão criados ou atualizados
        const users = [
            {
                name: "Carlos Eduardo",
                email: "carlos.eduardo@example.com",
                password: "123456",
            },
            {
                name: "Maria Fernanda",
                email: "maria.fernanda@example.com",
                password: "123456",
            },
        ];

        for (const item of users) {
            // Gerar senha criptografada
            const hashedPassword = await bcrypt.hash(item.password, 10);

            // Verificar se o usuário já existe pelo email
            let user = await userRepository.findOne({
                where: { email: item.email },
            });

            if (user) {
                // Atualizar usuário existente
                user.name = item.name;
                user.password = hashedPassword;
                user.situation = situation;

                await userRepository.save(user);

                console.log(`Usuário atualizado: ${item.name}`);
            } else {
                // Criar novo usuário
                user = userRepository.create({
                    name: item.name,
                    email: item.email,
                    password: hashedPassword,
                    situation: situation,
                });

                await userRepository.save(user);

                console.log(`Usuário criado: ${item.name}`);
            }
        }

        console.log("Seeds de usuários finalizadas com sucesso!");
    }
}
