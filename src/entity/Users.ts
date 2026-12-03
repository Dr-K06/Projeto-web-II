
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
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

    // Comparar senha informada com a senha armazenada
    async comparePassword(password: string): Promise<boolean> {
        return bcrypt.compare(password, this.password);
    }
}
