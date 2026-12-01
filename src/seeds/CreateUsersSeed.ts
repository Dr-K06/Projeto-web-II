
import { DataSource } from "typeorm";
import { User } from "../entity/Users";
import { Situation } from "../entity/Situations";

export default class CreateUsersSeed {

  public async run(dataSource: DataSource): Promise<void> {

    console.log("Iniciando a criação das seeds de usuários...");

    const userRepository = dataSource.getRepository(User);
    const situationRepository = dataSource.getRepository(Situation);

    // Verificar se já existem usuários
    const existingCount = await userRepository.count();

    if (existingCount > 0) {
      console.log("Usuários já existem no banco de dados. Pulando a criação das seeds de usuários.");
      return;
    }

    // Buscar situação pelo ID
    const situation = await situationRepository.findOne({
      where: { id: 1 },
    });

    if (!situation) {
      console.log("Situação não encontrada. Execute primeiro as seeds de situações.");
      return;
    }

    // Criar usuários
    const users = [
      {
        id: 1,
        name: "Carlos Eduardo",
        email: "carlos.eduardo@example.com",
        password: "123456",
        situation: situation,
      },
      {
        id: 2,
        name: "Maria Fernanda",
        email: "maria.fernanda@example.com",
        password: "123456",
        situation: situation,
      },
    ];

    await userRepository.save(users);

    console.log("Seeds de usuários criadas com sucesso!");
  }
}
