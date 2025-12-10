import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Lesson } from './entities/lesson.entity';
import { Content } from './entities/content.entity';
import { CreateLessonDto } from './dto/create-lesson.dto';
import { UpdateLessonDto } from './dto/update-lesson.dto';
import { CreateContentDto } from './dto/create-content.dto';
import { Section } from './entities/section.entity';
import { Course } from '../courses/entities/course.entity';
import { UserRole } from '../users/enums/user-role.enum';
import { LessonStatus } from './enums/lesson.enum'; // Import LessonStatus

@Injectable()
export class LessonsService {
  constructor(
    @InjectRepository(Lesson)
    private lessonsRepository: Repository<Lesson>,
    @InjectRepository(Content)
    private contentsRepository: Repository<Content>,
    @InjectRepository(Section)
    private sectionsRepository: Repository<Section>,
    @InjectRepository(Course)
    private coursesRepository: Repository<Course>,
  ) {}

  async create(createLessonDto: CreateLessonDto, userId: number): Promise<Lesson> {
    const section = await this.sectionsRepository.findOne({
      where: { id: createLessonDto.sectionId },
      relations: ['course', 'course.instructor'],
    });

    if (!section) {
      throw new NotFoundException('Section not found');
    }

    // Check if user is the instructor of the course
    if (section.course.instructor.id !== userId) {
      throw new ForbiddenException('You are not authorized to add lessons to this course');
    }

    const lesson = this.lessonsRepository.create(createLessonDto);

    const savedLesson = await this.lessonsRepository.save(lesson);
    
    // Update course total lessons
    await this.updateCourseTotalLessons(section.courseId);
    
    return savedLesson;
  }

  private async updateCourseTotalLessons(courseId: number): Promise<void> {
    const totalLessons = await this.lessonsRepository.count({
      where: { section: { courseId } },
    });

    await this.coursesRepository.update(courseId, { totalLessons });
  }

  async findAllBySection(sectionId: number): Promise<Lesson[]> {
    return await this.lessonsRepository.find({
      where: { sectionId },
      order: { orderIndex: 'ASC' },
      relations: ['contents'],
    });
  }

  async findOne(id: number, userId: number, userRole: UserRole): Promise<Lesson> {
    const lesson = await this.lessonsRepository.findOne({
      where: { id },
      relations: ['section', 'section.course', 'section.course.instructor', 'contents'],
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    // Check access
    const hasAccess = this.checkLessonAccess(lesson, userId, userRole);
    if (!hasAccess) {
      throw new ForbiddenException('You do not have access to this lesson');
    }

    return lesson;
  }

  private checkLessonAccess(lesson: Lesson, userId: number, userRole: UserRole): boolean {
    // Admin has full access
    if (userRole === UserRole.ADMIN) return true;

    // Instructor has access to their own course lessons
    if (userRole === UserRole.INSTRUCTOR && lesson.section.course.instructor.id === userId) {
      return true;
    }

    // Student access check sẽ được xử lý riêng (kiểm tra enrollment)
    if (userRole === UserRole.STUDENT) {
      // Tạm thời return true, sau sẽ implement enrollment check
      return true;
    }

    return false;
  }

  async update(id: number, updateLessonDto: UpdateLessonDto, userId: number): Promise<Lesson> {
    const lesson = await this.lessonsRepository.findOne({
      where: { id },
      relations: ['section', 'section.course', 'section.course.instructor'],
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    // Check if user is the instructor
    if (lesson.section.course.instructor.id !== userId) {
      throw new ForbiddenException('You are not authorized to update this lesson');
    }

    Object.assign(lesson, updateLessonDto);
    return await this.lessonsRepository.save(lesson);
  }

  async remove(id: number, userId: number): Promise<void> {
    const lesson = await this.lessonsRepository.findOne({
      where: { id },
      relations: ['section', 'section.course', 'section.course.instructor'],
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    if (lesson.section.course.instructor.id !== userId) {
      throw new ForbiddenException('You are not authorized to delete this lesson');
    }

    await this.lessonsRepository.remove(lesson);
    
    // Update course total lessons
    await this.updateCourseTotalLessons(lesson.section.courseId);
  }

  async addContent(createContentDto: CreateContentDto, userId: number): Promise<Content> {
    const lesson = await this.lessonsRepository.findOne({
      where: { id: createContentDto.lessonId },
      relations: ['section', 'section.course', 'section.course.instructor'],
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    if (lesson.section.course.instructor.id !== userId) {
      throw new ForbiddenException('You are not authorized to add content to this lesson');
    }

    const content = this.contentsRepository.create({
      ...createContentDto,
      lesson,
    });

    return await this.contentsRepository.save(content);
  }

  async getContents(lessonId: number): Promise<Content[]> {
    return await this.contentsRepository.find({
      where: { lessonId },
      order: { orderIndex: 'ASC' },
    });
  }

  // Thêm method để publish/unpublish lesson
  async updateStatus(id: number, status: LessonStatus, userId: number): Promise<Lesson> {
    const lesson = await this.lessonsRepository.findOne({
      where: { id },
      relations: ['section', 'section.course', 'section.course.instructor'],
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    if (lesson.section.course.instructor.id !== userId) {
      throw new ForbiddenException('You are not authorized to update this lesson status');
    }

    // Thêm logic publish/unpublish nếu cần
    lesson.isPublished = status === LessonStatus.PUBLISHED;
    return await this.lessonsRepository.save(lesson);
  }
}