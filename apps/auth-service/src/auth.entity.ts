import { ROLES } from "@app/contracts";
import type {Role} from '@app/contracts'
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from "typeorm";

@Entity('users')
export class User {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'int', unique: true, nullable: true }) employeeId: number | null;
  @Column({ type: 'varchar', length: 100, unique: true }) email: string;
  @Column({ type: 'varchar', length: 255, select: false }) passwordHash: string;
  @Column({ type: 'enum', enum: ROLES, default: 'EMPLOYEE' }) role: Role;
  @Column({ type: 'boolean', default: true }) isActive: boolean;
  @Column({ type: 'boolean', default: false }) mustChangePassword: boolean;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}
