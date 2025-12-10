import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  CreateDateColumn, 
  UpdateDateColumn, 
  ManyToOne, 
  JoinColumn, 
  BeforeInsert,
  ManyToMany,
  JoinTable,
  OneToMany
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { CourseStatus, CourseLevel } from '../enums/course.enum';
import { Category } from '../../categories/entities/category.entity';
import { Enrollment } from '../../enrollments/entities/enrollment.entity';

// Sử dụng forwardRef để tránh circular dependency
import { forwardRef } from '@nestjs/common';

@Entity('courses')
export class Course {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column({ unique: true })
  slug: string;

  @Column('text')
  description: string;

  @Column({ type: 'text', nullable: true })
  shortDescription: string;

  @Column({ nullable: true })
  thumbnailUrl: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  price: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  discountPrice: number;

  @Column({ default: false })
  isFree: boolean;

  @Column({
    type: 'enum',
    enum: CourseStatus,
    default: CourseStatus.DRAFT,
  })
  status: CourseStatus;

  @Column({
    type: 'enum',
    enum: CourseLevel,
    default: CourseLevel.BEGINNER,
  })
  level: CourseLevel;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  totalHours: number;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  averageRating: number;

  @Column({ default: 0 })
  totalStudents: number;

  @Column({ default: 0 })
  totalLessons: number;

  @ManyToOne(() => User, (user) => user.courses)
  @JoinColumn({ name: 'instructorId' })
  instructor: User;

  @Column()
  instructorId: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // THÊM RELATION VỚI CATEGORIES (Many-to-Many)
  @ManyToMany(() => Category, (category) => category.courses)
  @JoinTable({
    name: 'course_categories',
    joinColumn: {
      name: 'course_id',
      referencedColumnName: 'id',
    },
    inverseJoinColumn: {
      name: 'category_id',
      referencedColumnName: 'id',
    },
  })
  categories: Category[];

  @OneToMany(() => Enrollment, (enrollment) => enrollment.course)
  enrollments: Enrollment[];

  // Để tránh circular dependency, chúng ta sẽ định nghĩa relations trong service
  // sections: Section[];
  // lessons: Lesson[];

  @BeforeInsert()
  generateSlug() {
    if (!this.slug && this.title) {
      this.slug = this.title
        .toLowerCase()
        .replace(/[^\w\s]/gi, '')
        .replace(/\s+/g, '-');
    }
  }

  // Virtual properties (not stored in DB)
  get isDiscounted(): boolean {
    return this.discountPrice !== null && this.discountPrice < this.price;
  }

  get finalPrice(): number {
    if (this.isFree) return 0;
    return this.isDiscounted ? this.discountPrice : this.price;
  }

  get isPublished(): boolean {
    return this.status === CourseStatus.PUBLISHED;
  }
}