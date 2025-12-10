import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, Between, FindOptionsWhere } from 'typeorm';
import { Course } from './entities/course.entity';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { FilterCourseDto } from './dto/filter-course.dto';
import { User, UserRole } from '../users/entities/user.entity';
import { CourseStatus } from './enums/course.enum';

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(Course)
    private coursesRepository: Repository<Course>,
  ) {}

  async create(createCourseDto: CreateCourseDto, instructor: User): Promise<Course> {
    const course = this.coursesRepository.create({
      ...createCourseDto,
      instructor,
      instructorId: instructor.id,
    });

    return await this.coursesRepository.save(course);
  }

  async findAll(filterDto: FilterCourseDto): Promise<{ courses: Course[]; total: number }> {
    const { 
      search, 
      status, 
      level, 
      minPrice, 
      maxPrice, 
      isFree, 
      instructorId,
      page = 1, 
      limit = 10, 
      sortBy = 'createdAt', 
      sortOrder = 'DESC' 
    } = filterDto;

    const where: FindOptionsWhere<Course> = {};

    // Search by title or description
    if (search) {
      where.title = Like(`%${search}%`);
    }

    // Filter by status
    if (status) {
      where.status = status;
    }

    // Filter by level
    if (level) {
      where.level = level;
    }

    // Filter by price range
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = Between(minPrice || 0, maxPrice || 1000000000);
    }

    // Filter by free courses
    if (isFree !== undefined) {
      where.isFree = isFree;
    }

    // Filter by instructor
    if (instructorId) {
      where.instructorId = instructorId;
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Create order object safely
    const order: any = {};
    if (sortBy && (sortBy === 'createdAt' || sortBy === 'price' || sortBy === 'title')) {
      order[sortBy] = sortOrder;
    } else {
      order['createdAt'] = 'DESC';
    }

    // Execute query
    const [courses, total] = await this.coursesRepository.findAndCount({
      where,
      relations: ['instructor'],
      order,
      skip,
      take: limit,
    });

    return { courses, total };
  }

  async findOne(id: number): Promise<Course> {
    const course = await this.coursesRepository.findOne({
      where: { id },
      relations: ['instructor'],
    });

    if (!course) {
      throw new NotFoundException(`Course with ID ${id} not found`);
    }

    return course;
  }

  async findOneBySlug(slug: string): Promise<Course> {
    const course = await this.coursesRepository.findOne({
      where: { slug },
      relations: ['instructor'],
    });

    if (!course) {
      throw new NotFoundException(`Course with slug ${slug} not found`);
    }

    return course;
  }

  async update(id: number, updateCourseDto: UpdateCourseDto, user: User): Promise<Course> {
    const course = await this.findOne(id);

    // Check permission: only instructor or admin can update
    if (course.instructorId !== user.id && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('You are not allowed to update this course');
    }

    Object.assign(course, updateCourseDto);
    return await this.coursesRepository.save(course);
  }

  async remove(id: number, user: User): Promise<void> {
    const course = await this.findOne(id);

    // Check permission
    if (course.instructorId !== user.id && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('You are not allowed to delete this course');
    }

    await this.coursesRepository.remove(course);
  }

  async findInstructorCourses(instructorId: number): Promise<Course[]> {
    return await this.coursesRepository.find({
      where: { instructorId },
      relations: ['instructor'],
      order: { createdAt: 'DESC' },
    });
  }

  async publishCourse(id: number, user: User): Promise<Course> {
    const course = await this.findOne(id);

    // Check permission
    if (course.instructorId !== user.id && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('You are not allowed to publish this course');
    }

    course.status = CourseStatus.PUBLISHED; // Sửa thành enum
    return await this.coursesRepository.save(course);
  }

  async incrementStudents(id: number): Promise<void> {
    await this.coursesRepository.increment({ id }, 'totalStudents', 1);
  }

  async updateRating(id: number, newRating: number): Promise<void> {
    const course = await this.findOne(id);
    
    // Calculate new average rating
    const totalRatings = course.averageRating * course.totalStudents;
    const newTotalStudents = course.totalStudents + 1;
    const newAverage = (totalRatings + newRating) / newTotalStudents;

    course.averageRating = parseFloat(newAverage.toFixed(2));
    course.totalStudents = newTotalStudents;
    
    await this.coursesRepository.save(course);
  }
}