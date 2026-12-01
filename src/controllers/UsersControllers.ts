
import express, { Request, Response } from 'express';
import { AppDataSource } from '../data-source';
import { User } from '../entity/Users';
import { Situation } from '../entity/Situations';
import { PaginationService } from '../services/PaginationService';
import * as yup from 'yup';
import { Not } from 'typeorm';

const Router = express.Router();

// ESQUEMA DE VALIDAÇÃO
const userSchema = yup.object({
  name: yup.string()
    .required('O campo nome é obrigatório!')
    .min(3, 'O nome deve ter no mínimo 3 caracteres!'),

  email: yup.string()
    .email('O campo email deve conter um email válido!')
    .required('O campo email é obrigatório!'),

  situationId: yup.number()
    .integer('O ID da situação deve ser um número inteiro!')
    .positive('O ID da situação deve ser positivo!')
    .required('O campo situação é obrigatório!'),
});

// LISTAR USUÁRIOS COM PAGINAÇÃO
Router.get('/users', async (req: Request, res: Response) => {
  try {
    const userRepository = AppDataSource.getRepository(User);

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    if (!Number.isInteger(page) || page < 1) {
      return res.status(400).json({
        message: 'O número da página deve ser um inteiro positivo!',
      });
    }

    if (!Number.isInteger(limit) || limit < 1) {
      return res.status(400).json({
        message: 'O limite deve ser um inteiro positivo!',
      });
    }

    const result = await PaginationService.paginate(
      userRepository,
      page,
      limit,
      { id: 'DESC' },
    );

    return res.status(200).json(result);

  } catch (error) {
    console.error('Erro ao listar usuários:', error);

    return res.status(500).json({
      message: 'Erro ao listar usuários!',
    });
  }
});

// BUSCAR USUÁRIO PELO ID
Router.get('/users/:id', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: 'ID inválido!',
      });
    }

    const userRepository = AppDataSource.getRepository(User);

    const user = await userRepository.findOne({
      where: { id },
      relations: {
        situation: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        message: 'Usuário não encontrado!',
      });
    }

    return res.status(200).json(user);

  } catch (error) {
    console.error('Erro ao buscar usuário:', error);

    return res.status(500).json({
      message: 'Erro ao buscar usuário!',
    });
  }
});

// CADASTRAR USUÁRIO
Router.post('/users', async (req: Request, res: Response) => {
  try {
    const data = await userSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    const userRepository = AppDataSource.getRepository(User);
    const situationRepository = AppDataSource.getRepository(Situation);

    // Verificar se o email já está cadastrado
    const existingUser = await userRepository.findOne({
      where: { email: data.email },
    });

    if (existingUser) {
      return res.status(400).json({
        message: 'Já existe um usuário com esse email!',
      });
    }

    // Buscar situação pelo ID
    const situation = await situationRepository.findOneBy({
      id: data.situationId,
    });

    if (!situation) {
      return res.status(404).json({
        message: 'Situação não encontrada!',
      });
    }

    // Criar usuário
    const newUser = userRepository.create({
      name: data.name,
      email: data.email,
      situation,
    });

    await userRepository.save(newUser);

    return res.status(201).json({
      message: 'Usuário criado com sucesso!',
      user: newUser,
    });

  } catch (error) {
    if (error instanceof yup.ValidationError) {
      return res.status(400).json({
        message: error.errors,
      });
    }

    console.error('Erro ao criar usuário:', error);

    return res.status(500).json({
      message: 'Erro ao criar usuário!',
    });
  }
});

// ATUALIZAR USUÁRIO PELO ID
Router.put('/users/:id', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: 'ID inválido!',
      });
    }

    const data = await userSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    const userRepository = AppDataSource.getRepository(User);
    const situationRepository = AppDataSource.getRepository(Situation);

    // Buscar usuário
    const user = await userRepository.findOne({
      where: { id },
      relations: {
        situation: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        message: 'Usuário não encontrado!',
      });
    }

    // Verificar se o email já pertence a outro usuário
    const existingUser = await userRepository.findOne({
      where: {
        email: data.email,
        id: Not(id),
      },
    });

    if (existingUser) {
      return res.status(400).json({
        message: 'Já existe outro usuário com esse email!',
      });
    }

    // Buscar situação
    const situation = await situationRepository.findOneBy({
      id: data.situationId,
    });

    if (!situation) {
      return res.status(404).json({
        message: 'Situação não encontrada!',
      });
    }

    // Atualizar dados
    user.name = data.name;
    user.email = data.email;
    user.situation = situation;

    const updatedUser = await userRepository.save(user);

    return res.status(200).json({
      message: 'Usuário atualizado com sucesso!',
      user: updatedUser,
    });

  } catch (error) {
    if (error instanceof yup.ValidationError) {
      return res.status(400).json({
        message: error.errors,
      });
    }

    console.error('Erro ao atualizar usuário:', error);

    return res.status(500).json({
      message: 'Erro ao atualizar usuário!',
    });
  }
});

// EXCLUIR USUÁRIO PELO ID
Router.delete('/users/:id', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: 'ID inválido!',
      });
    }

    const userRepository = AppDataSource.getRepository(User);

    // Buscar usuário
    const user = await userRepository.findOneBy({ id });

    if (!user) {
      return res.status(404).json({
        message: 'Usuário não encontrado!',
      });
    }

    // Excluir usuário
    await userRepository.remove(user);

    return res.status(200).json({
      message: 'Usuário excluído com sucesso!',
    });

  } catch (error) {
    console.error('Erro ao excluir usuário:', error);

    return res.status(500).json({
      message: 'Erro ao excluir usuário!',
    });
  }
});

export default Router;
