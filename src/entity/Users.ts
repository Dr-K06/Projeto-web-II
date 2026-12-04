
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    BeforeInsert,
    BeforeUpdate,
} from "typeorm";

import { Situation } from "./Situations";
import bcrypt from "bcrypt";

@Entity("users")
export class User {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column()
    name!: string;

    @Column({ unique: true })
    email!: string;

    @Column()
    password!: string;

    // Token utilizado na recuperação de senha
    @Column({
        type: "varchar",
        length: 255,
        unique: true,
        nullable: true,
    })
    recoverPassword!: string | null;

    @ManyToOne(
        () => Situation,
        (situation) => situation.users
    )
    @JoinColumn({ name: "situationId" })
    situation!: Situation;

    @Column({
        type: "timestamp",
        default: () => "CURRENT_TIMESTAMP",
    })
    createdAt!: Date;

    @Column({
        type: "timestamp",
        default: () => "CURRENT_TIMESTAMP",
        onUpdate: "CURRENT_TIMESTAMP",
    })
    updatedAt!: Date;

    // Criptografar senha antes de inserir ou atualizar
    @BeforeInsert()
    @BeforeUpdate()
    async hashPassword(): Promise<void> {
        if (this.password && !this.password.startsWith("$2")) {
            this.password = await bcrypt.hash(this.password, 10);
        }
    }

    // Comparar senha informada com a senha armazenada
    async comparePassword(password: string): Promise<boolean> {
        return bcrypt.compare(password, this.password);
    }
}
