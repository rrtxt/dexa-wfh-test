import { Column, CreateDateColumn, DeleteDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('employees')
export class Employee {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar', length: 12, unique: true }) nip: string;
  @Column({ type: 'varchar', length: 100 }) fullname: string;
  @Column({ type: 'varchar', length: 100, unique: true }) email: string;
  @Column({ type: 'varchar', length: 20, nullable: true }) phone: string | null;
  @Column({ type: 'varchar', length: 100 }) position: string;
  @Column({ type: 'varchar', length: 100 }) department: string;
  @Column({ default: true }) isActive: boolean;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
  @DeleteDateColumn() deletedAt: Date;
}
