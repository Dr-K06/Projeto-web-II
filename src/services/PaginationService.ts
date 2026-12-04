
import {
    Repository,
    ObjectLiteral,
    FindOptionsOrder,
    FindOptionsRelations,
} from "typeorm";

export interface PaginationResult<T> {
    data: T[];
    totalRecords: number;
    currentPage: number;
    lastPage: number;
    limit: number;
    previousPage: boolean;
    nextPage: boolean;
    relations?: string[];
}

export class PaginationService {
    static async paginate<T extends ObjectLiteral>(
        repository: Repository<T>,
        page: number = 1,
        limit: number = 10,
        order: FindOptionsOrder<T> = {},
        relations?: string[],
    ): Promise<PaginationResult<T>> {

        // Validar o número da página
        if (!Number.isInteger(page) || page < 1) {
            throw new Error(
                "O número da página deve ser um inteiro positivo!"
            );
        }

        // Validar o limite de registros
        if (!Number.isInteger(limit) || limit < 1) {
            throw new Error(
                "O limite deve ser um inteiro positivo!"
            );
        }

        // Contar os registros existentes
        const totalRecords = await repository.count();

        // Calcular a última página
        const lastPage = Math.ceil(totalRecords / limit);

        // Verificar se a página solicitada existe
        if (totalRecords > 0 && page > lastPage) {
            throw new Error(`A página ${page} não existe!`);
        }

        // Calcular o deslocamento
        const offset = (page - 1) * limit;

        // Converter os relacionamentos para o formato do TypeORM
        const relationsObject: FindOptionsRelations<T> | undefined =
            relations
                ? Object.fromEntries(
                    relations.map((relation) => [relation, true])
                ) as FindOptionsRelations<T>
                : undefined;

        // Buscar os registros da página
        const records = await repository.find({
            take: limit,
            skip: offset,
            order,
            relations: relationsObject,
        });

        // Retornar os dados e informações da paginação
        return {
            data: records,
            totalRecords,
            currentPage: page,
            lastPage,
            limit,
            previousPage: page > 1,
            nextPage: page < lastPage,
            relations,
        };
    }
}
