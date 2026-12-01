
import { DataSource } from "typeorm";
import { User } from "../entity/Users";
import { Situation } from "../entity/Situations";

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
        "Situação de ID 1 não encontrada. Execute primeiro a seed de situações."
      );
    }

    // Usuários com IDs definidos pelo trabalho
    const users = [
      {
        id: 1,
        name: "Carlos Eduardo",
        email: "carlos.eduardo@example.com",
        situation: situation,
      },
      {
        id: 2,
        name: "Maria Fernanda",
        email: "maria.fernanda@example.com",
        situation: situation,
      },
    ];

    for (const userData of users) {
      const existingUser = await userRepository.findOne({
        where: [
          { id: userData.id },
          { email: userData.email },
        ],
      });

      if (existingUser) {
        console.log(
          `Usuário de ID ${userData.id} ou e-mail ${userData.email} já existe. Ignorando...`
        );
        continue;
      }

      const newUser = userRepository.create(userData);

      await userRepository.save(newUser);

      console.log(
        `Usuário ${userData.name}, ID ${userData.id}, cadastrado com sucesso!`
      );
    }

    console.log("Seeds de usuários executadas com sucesso!");
  }
}
