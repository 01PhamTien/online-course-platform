import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Lesson } from './lesson.entity';

@Entity('contents')
export class Content {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column('text')
  content: string; // HTML content

  @Column({ default: 0 })
  orderIndex: number;

  @ManyToOne(() => Lesson, lesson => lesson.contents, { onDelete: 'CASCADE' })
  lesson: Lesson;

  @Column()
  lessonId: number;
}