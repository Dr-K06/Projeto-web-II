import express, { Request, Response } from 'express';
import { AppDataSource } from '../data-source';
import { User } from '../entity/Users';
import { Situation } from '../entity/Situations';
import { PaginationService } from '../services/PaginationService';
import * as yup from 'yup';
import { Not } from 'typeorm';
import bcrypt from 'bcrypt';
import { verifyToken } from '../middlewares/authMiddleware';

const Router = express.Router();

// ==========================================
// VALIDAÇÃO PARA CADASTRO
// ==========================================

const createUserSchema = yup.object({
    name: yup.string()
        .trim()
        .required('O campo nome é obrigatório!')
        .min(3, 'O nome deve ter no mínimo 3 caracteres!'),

    email: yup.string()
        .trim()
        .email('O campo email deve conter um email válido!')
        .required('O campo email é obrigatório!'),

    password: yup.string()
        .required('O campo senha é obrigatório!')
        .min(6, 'A senha deve ter no mínimo 6 caracteres!'),

    situationId: yup.number()
        .integer('O ID da situação deve ser um número inteiro!')
        .positive('O ID da situação deve ser positivo!')
        .required('O campo situação é obrigatório!'),
});

// ==========================================
// VALIDAÇÃO PARA ATUALIZAÇÃO
// ==========================================

const updateUserSchema = yup.object({
    name: yup.string()
        .trim()
        .required('O campo nome é obrigatório!')
        .min(3, 'O nome deve ter no mínimo 3 caracteres!'),

    email: yup.string()
        .trim()
        .email('O campo email deve conter um email válido!')
        .required('O campo email é obrigatório!'),

    password: yup.string()
        .min(6, 'A senha deve ter no mínimo 6 caracteres!')
        .optional(),

    situationId: yup.number()
        .integer('O ID da situação deve ser um número inteiro!')
        .positive('O ID da situação deve ser positivo!')
        .required('O campo situação é obrigatório!'),
});

// ==========================================
// VALIDAÇÃO PARA ALTERAÇÃO DE SENHA
// ==========================================

const passwordSchema = yup.object({
    password: yup.string()
        .required('O campo senha é obrigatório!')
        .min(6, 'A senha deve ter no mínimo 6 caracteres!'),
});

// ==========================================
// LISTAR USUÁRIOS COM PAGINAÇÃO
// GET /users
// ==========================================

Router.get('/users', verifyToken, async (req: Request, res: Response) => {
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

        // Ocultar senha e chave de recuperação
        const safeResult = Object.fromEntries(
            Object.entries(result).map(([key, value]) => [
                key,
                Array.isArray(value)
                    ? value.map((user: User) => {
                        const {
                            password,
                            recoverPassword,
                            ...userWithoutSensitiveData
                        } = user;

                        return userWithoutSensitiveData;
                    })
                    : value,
            ])
        );

        return res.status(200).json(safeResult);

    } catch (error) {
        console.error('Erro ao listar usuários:', error);

        return res.status(500).json({
            message: 'Erro ao listar usuários!',
        });
    }
});

// ==========================================
// BUSCAR USUÁRIO PELO ID
// GET /users/:id
// ==========================================

Router.get('/users/:id', verifyToken, async (req: Request, res: Response) => {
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

        const {
            password,
            recoverPassword,
            ...userWithoutSensitiveData
        } = user;

        return res.status(200).json(userWithoutSensitiveData);

    } catch (error) {
        console.error('Erro ao buscar usuário:', error);

        return res.status(500).json({
            message: 'Erro ao buscar usuário!',
        });
    }
});

// ==========================================
// CADASTRAR USUÁRIO
// POST /users
// ==========================================

Router.post('/users', verifyToken, async (req: Request, res: Response) => {
    try {
        const data = await createUserSchema.validate(req.body, {
            abortEarly: false,
            stripUnknown: true,
        });

        const userRepository = AppDataSource.getRepository(User);
        const situationRepository = AppDataSource.getRepository(Situation);

        const existingUser = await userRepository.findOne({
            where: { email: data.email },
        });

        if (existingUser) {
            return res.status(400).json({
                message: 'Já existe um usuário com esse email!',
            });
        }

        const situation = await situationRepository.findOneBy({
            id: data.situationId,
        });

        if (!situation) {
            return res.status(404).json({
                message: 'Situação não encontrada!',
            });
        }

        // Criptografar senha
        const hashedPassword = await bcrypt.hash(data.password, 10);

        const newUser = userRepository.create({
            name: data.name,
            email: data.email,
            password: hashedPassword,
            situation,
        });

        await userRepository.save(newUser);

        return res.status(201).json({
            message: 'Usuário criado com sucesso!',
            user: {
                id: newUser.id,
                name: newUser.name,
                email: newUser.email,
                situation: newUser.situation,
                createdAt: newUser.createdAt,
                updatedAt: newUser.updatedAt,
            },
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

// ==========================================
// ALTERAR SOMENTE A SENHA
// PUT /users-password/:id
// ==========================================

Router.put(
    '/users-password/:id',
    verifyToken,
    async (req: Request, res: Response) => {
        try {
            const id = Number(req.params.id);

            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({
                    message: 'ID inválido!',
                });
            }

            const data = await passwordSchema.validate(req.body, {
                abortEarly: false,
                stripUnknown: true,
            });

            const userRepository = AppDataSource.getRepository(User);

            const user = await userRepository.findOneBy({ id });

            if (!user) {
                return res.status(404).json({
                    message: 'Usuário não encontrado!',
                });
            }

            // Criptografar e atualizar a nova senha
            user.password = await bcrypt.hash(data.password, 10);

            await userRepository.save(user);

            return res.status(200).json({
                message: 'Senha do usuário atualizada com sucesso!',
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                },
            });

        } catch (error) {
            if (error instanceof yup.ValidationError) {
                return res.status(400).json({
                    message: error.errors,
                });
            }

            console.error('Erro ao atualizar senha do usuário:', error);

            return res.status(500).json({
                message: 'Erro ao atualizar senha do usuário!',
            });
        }
    }
);

// ==========================================
// ATUALIZAR USUÁRIO PELO ID
// PUT /users/:id
// ==========================================

Router.put('/users/:id', async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: 'ID inválido!',
            });
        }

        const data = await updateUserSchema.validate(req.body, {
            abortEarly: false,
            stripUnknown: true,
        });

        const userRepository = AppDataSource.getRepository(User);
        const situationRepository = AppDataSource.getRepository(Situation);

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

        const situation = await situationRepository.findOneBy({
            id: data.situationId,
        });

        if (!situation) {
            return res.status(404).json({
                message: 'Situação não encontrada!',
            });
        }

        user.name = data.name;
        user.email = data.email;
        user.situation = situation;

        // Alterar senha somente se uma nova senha for informada
        if (data.password) {
            user.password = await bcrypt.hash(data.password, 10);
        }

        const updatedUser = await userRepository.save(user);

        return res.status(200).json({
            message: 'Usuário atualizado com sucesso!',
            user: {
                id: updatedUser.id,
                name: updatedUser.name,
                email: updatedUser.email,
                situation: updatedUser.situation,
                createdAt: updatedUser.createdAt,
                updatedAt: updatedUser.updatedAt,
            },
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

// ==========================================
// EXCLUIR USUÁRIO PELO ID
// DELETE /users/:id
// ==========================================

Router.delete('/users/:id', async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: 'ID inválido!',
            });
        }

        const userRepository = AppDataSource.getRepository(User);

        const user = await userRepository.findOneBy({ id });

        if (!user) {
            return res.status(404).json({
                message: 'Usuário não encontrado!',
            });
        }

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