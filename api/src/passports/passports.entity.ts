import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Employee } from '../employees/employees.entity';

@Entity('passports')
export class Passport {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    name: 'employee_id',
    type: 'uuid',
    unique: true,
  })
  employeeId: string;

  @OneToOne(() => Employee)
  @JoinColumn({ name: 'employee_id' })
  employee: Employee;

  @Column({ type: 'char', length: 4 })
  series: string;

  @Column({ type: 'char', length: 6 })
  number: string;

  @Column({ name: 'issued_by', type: 'text' })
  issuedBy: string;

  @Column({ name: 'issued_at', type: 'date' })
  issuedAt: string;

  @Column({
    name: 'division_code',
    type: 'char',
    length: 7,
  })
  divisionCode: string;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
  })
  createdAt: Date;
}