import { Injectable, NotFoundException, ConflictException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Enrollment } from './entities/enrollment.entity';
import { CreateEnrollmentDto } from './dto/create-enrollment.dto';
import { UpdateEnrollmentDto } from './dto/update-enrollment.dto';
import { EnrollmentProgressDto } from './dto/enrollment-progress.dto';
import { User, UserRole } from '../users/entities/user.entity';
import { Course } from '../courses/entities/course.entity';
import { EnrollmentStatus } from './enums/enrollment.enum';

@Injectable()
export class EnrollmentsService {
  constructor(
    @InjectRepository(Enrollment)
    private enrollmentsRepository: Repository<Enrollment>,
    @InjectRepository(Course)
    private coursesRepository: Repository<Course>,
  ) {}

  async enroll(createEnrollmentDto: CreateEnrollmentDto, user: User): Promise<Enrollment> {
    // Check if course exists
    const course = await this.coursesRepository.findOne({ 
      where: { id: createEnrollmentDto.courseId } 
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Check if already enrolled
    const existingEnrollment = await this.enrollmentsRepository.findOne({
      where: {
        userId: user.id,
        courseId: createEnrollmentDto.courseId,
      },
    });

    if (existingEnrollment) {
      throw new ConflictException('Already enrolled in this course');
    }

    // Create enrollment
    const enrollment = this.enrollmentsRepository.create({
      userId: user.id,
      courseId: createEnrollmentDto.courseId,
      user,
      course,
      notes: createEnrollmentDto.notes,
      totalLessons: course.totalLessons || 0,
    });

    const savedEnrollment = await this.enrollmentsRepository.save(enrollment);

    // Update course student count
    await this.coursesRepository.increment({ id: course.id }, 'totalStudents', 1);

    return savedEnrollment;
  }

  async findAll(user: User, filters?: any): Promise<Enrollment[]> {
    const where: any = { userId: user.id };

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.courseId) {
      where.courseId = filters.courseId;
    }

    return await this.enrollmentsRepository.find({
      where,
      relations: ['course', 'course.instructor'],
      order: { enrolledAt: 'DESC' },
    });
  }

  async findOne(id: number, user: User): Promise<Enrollment> {
    const enrollment = await this.enrollmentsRepository.findOne({
      where: { id },
      relations: ['course', 'course.instructor', 'user'],
    });

    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    // Check permission: user can only access their own enrollments (except admin)
    if (enrollment.userId !== user.id && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Not authorized to access this enrollment');
    }

    return enrollment;
  }

  async update(id: number, updateEnrollmentDto: UpdateEnrollmentDto, user: User): Promise<Enrollment> {
    const enrollment = await this.findOne(id, user);

    // Update fields
    if (updateEnrollmentDto.status !== undefined) {
      enrollment.status = updateEnrollmentDto.status;
      
      if (updateEnrollmentDto.status === EnrollmentStatus.COMPLETED && !enrollment.completedAt) {
        enrollment.completedAt = new Date();
        enrollment.progressPercentage = 100;
      }
    }

    if (updateEnrollmentDto.progressPercentage !== undefined) {
      enrollment.progressPercentage = Math.min(100, Math.max(0, updateEnrollmentDto.progressPercentage));
      
      if (enrollment.progressPercentage >= 100 && enrollment.status === EnrollmentStatus.ACTIVE) {
        enrollment.status = EnrollmentStatus.COMPLETED;
        enrollment.completedAt = new Date();
      }
    }

    if (updateEnrollmentDto.completedLessonIds !== undefined) {
      enrollment.completedLessonIds = updateEnrollmentDto.completedLessonIds;
      enrollment.completedLessons = updateEnrollmentDto.completedLessonIds.length;
      
      // Update progress percentage
      if (enrollment.totalLessons > 0) {
        enrollment.progressPercentage = parseFloat(
          ((enrollment.completedLessons / enrollment.totalLessons) * 100).toFixed(2)
        );
      }
    }

    if (updateEnrollmentDto.notes !== undefined) {
      enrollment.notes = updateEnrollmentDto.notes;
    }

    enrollment.lastAccessedAt = new Date();
    
    return await this.enrollmentsRepository.save(enrollment);
  }

  async updateProgress(id: number, progressDto: EnrollmentProgressDto, user: User): Promise<Enrollment> {
    const enrollment = await this.findOne(id, user);

    let completedLessonIds = enrollment.completedLessonIds || [];

    if (progressDto.isCompleted) {
      // Add lesson to completed if not already
      if (!completedLessonIds.includes(progressDto.lessonId)) {
        completedLessonIds.push(progressDto.lessonId);
      }
    } else {
      // Remove lesson from completed
      completedLessonIds = completedLessonIds.filter(id => id !== progressDto.lessonId);
    }

    enrollment.completedLessonIds = completedLessonIds;
    enrollment.completedLessons = completedLessonIds.length;
    
    // Update progress percentage
    if (enrollment.totalLessons > 0) {
      enrollment.progressPercentage = parseFloat(
        ((enrollment.completedLessons / enrollment.totalLessons) * 100).toFixed(2)
      );
    }

    // Auto-complete if 100%
    if (enrollment.progressPercentage >= 100 && enrollment.status === EnrollmentStatus.ACTIVE) {
      enrollment.status = EnrollmentStatus.COMPLETED;
      enrollment.completedAt = new Date();
    }

    enrollment.lastAccessedAt = new Date();

    return await this.enrollmentsRepository.save(enrollment);
  }

  async cancel(id: number, user: User): Promise<void> {
    const enrollment = await this.findOne(id, user);

    if (enrollment.status === EnrollmentStatus.CANCELLED) {
      throw new BadRequestException('Enrollment already cancelled');
    }

    enrollment.status = EnrollmentStatus.CANCELLED;
    await this.enrollmentsRepository.save(enrollment);

    // Decrement course student count
    await this.coursesRepository.decrement({ id: enrollment.courseId }, 'totalStudents', 1);
  }

  async getMyEnrollments(user: User): Promise<Enrollment[]> {
    return await this.enrollmentsRepository.find({
      where: { userId: user.id, status: EnrollmentStatus.ACTIVE },
      relations: ['course', 'course.instructor'],
      order: { lastAccessedAt: 'DESC' },
    });
  }

  async getCourseEnrollments(courseId: number, user: User): Promise<Enrollment[]> {
    const course = await this.coursesRepository.findOne({ where: { id: courseId } });
    
    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Only instructor or admin can see course enrollments
    if (course.instructorId !== user.id && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Not authorized to view enrollments for this course');
    }

    return await this.enrollmentsRepository.find({
      where: { courseId },
      relations: ['user'],
      order: { enrolledAt: 'DESC' },
    });
  }

  async getEnrollmentStats(userId: number): Promise<any> {
    const [totalEnrollments, activeEnrollments, completedEnrollments] = await Promise.all([
      this.enrollmentsRepository.count({ where: { userId } }),
      this.enrollmentsRepository.count({ where: { userId, status: EnrollmentStatus.ACTIVE } }),
      this.enrollmentsRepository.count({ where: { userId, status: EnrollmentStatus.COMPLETED } }),
    ]);

    const averageProgress = await this.enrollmentsRepository
      .createQueryBuilder('enrollment')
      .select('AVG(enrollment.progressPercentage)', 'avgProgress')
      .where('enrollment.userId = :userId', { userId })
      .andWhere('enrollment.status = :status', { status: EnrollmentStatus.ACTIVE })
      .getRawOne();

    return {
      totalEnrollments,
      activeEnrollments,
      completedEnrollments,
      cancelledEnrollments: totalEnrollments - activeEnrollments - completedEnrollments,
      averageProgress: parseFloat(averageProgress?.avgProgress || 0).toFixed(2),
    };
  }
}