
import { Column, CreateDateColumn, Entity, Index, Unique, PrimaryGeneratedColumn } from 'typeorm';

@Entity('attendances')
@Unique('uq_attendance_emnployee_day', ['employeeId', 'workDate'])
export class Attendance {
  @PrimaryGeneratedColumn() id: number;
  @Index() @Column({ type: 'int' }) employeeId: number;
  @Column({ type: 'date' }) workDate: string;
  @Column({ type: 'datetime', precision: 3 }) attendAt: Date;
  @Column({ type: 'text' }) photoKey: string;
  @CreateDateColumn() createdAt: Date;
}
