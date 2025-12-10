import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, Unique, Index } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Course } from '../../courses/entities/course.entity';
import { EnrollmentStatus } from '../enums/enrollment.enum';

@Entity('enrollments')
@Unique(['userId', 'courseId']) // Mỗi user chỉ enroll 1 lần vào 1 course
@Index(['userId', 'status']) // Index cho performance
@Index(['courseId', 'enrolledAt'])
export class Enrollment {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @Column()
  courseId: number;

  @ManyToOne(() => User, (user) => user.enrollments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @ManyToOne(() => Course, (course) => course.enrollments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'courseId' })
  course: Course;

  @Column({
    type: 'enum',
    enum: EnrollmentStatus,
    default: EnrollmentStatus.ACTIVE,
  })
  status: EnrollmentStatus;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  progressPercentage: number; // 0.00 - 100.00

  @Column({ nullable: true })
  completedAt: Date;

  @Column({ default: 0 })
  completedLessons: number;

  @Column({ default: 0 })
  totalLessons: number;

  @Column({ type: 'json', nullable: true })
  completedLessonIds: number[]; // Array of lesson IDs đã hoàn thành

  @Column({ nullable: true, type: 'text' })
  notes: string;

  @CreateDateColumn()
  enrolledAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ nullable: true })
  lastAccessedAt: Date;

  // Virtual properties
  get isActive(): boolean {
    return this.status === EnrollmentStatus.ACTIVE;
  }

  get isCompleted(): boolean {
    return this.status === EnrollmentStatus.COMPLETED;
  }

  get duration(): number {
    if (!this.enrolledAt) return 0;
    const now = new Date();
    const diff = now.getTime() - this.enrolledAt.getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24)); // Số ngày
  }
}