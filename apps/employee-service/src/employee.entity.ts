import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('employees')
export class Employee {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar', length: 30, unique: true }) nip: string;
  @Column({ type: 'varchar', length: 100 }) fullName: string;
  @Column({ type: 'varchar', length: 100, unique: true }) email: string;
  @Column({ type: 'varchar', length: 20, nullable: true }) phone: string | null;
  @Column({ type: 'varchar', length: 100 }) position: string;
  @Column({ type: 'varchar', length: 100 }) department: string;
  @Column({ default: true }) isActive: boolean;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}
