import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { Section } from './section.entity';
import { Content } from './content.entity';
import { LessonType, LessonStatus } from '../enums/lesson.enum'; // Import cả LessonStatus

@Entity('lessons')
export class Lesson {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column('text', { nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: LessonType,
    default: LessonType.VIDEO
  })
  type: LessonType;

  @Column({
    type: 'enum',
    enum: LessonStatus,
    default: LessonStatus.DRAFT
  })
  status: LessonStatus; // Thêm property status

  @Column({ nullable: true })
  videoUrl: string;

  @Column({ nullable: true })
  duration: number; // in minutes

  @Column({ default: 0 })
  orderIndex: number;

  @Column({ default: true })
  isPublished: boolean;

  @Column({ default: false })
  isFree: boolean;

  @Column('text', { nullable: true })
  content: string; // For article lessons

  @ManyToOne(() => Section, section => section.lessons, { onDelete: 'CASCADE' })
  section: Section;

  @Column()
  sectionId: number;

  @OneToMany(() => Content, content => content.lesson, { cascade: true })
  contents: Content[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}