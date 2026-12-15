
import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('attendances')
export class Attendance {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'int', unique: true }) employeeId: number;
  @Column({ type: 'datetime' }) attendAt: Date;
  @Column({ type: 'text' }) imageUrl: string;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}
