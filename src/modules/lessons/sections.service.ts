import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Section } from './entities/section.entity';
import { CreateSectionDto } from './dto/create-section.dto';
import { UpdateSectionDto } from './dto/update-section.dto';
import { Course } from '../courses/entities/course.entity';

@Injectable()
export class SectionsService {
  constructor(
    @InjectRepository(Section)
    private sectionsRepository: Repository<Section>,
    @InjectRepository(Course)
    private coursesRepository: Repository<Course>,
  ) {}

  async create(createSectionDto: CreateSectionDto, userId: number): Promise<Section> {
    const course = await this.coursesRepository.findOne({
      where: { id: createSectionDto.courseId },
      relations: ['instructor'],
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Check if user is the instructor of the course
    if (course.instructor.id !== userId) {
      throw new ForbiddenException('You are not authorized to add sections to this course');
    }

    const section = this.sectionsRepository.create({
      ...createSectionDto,
      course,
    });

    return await this.sectionsRepository.save(section);
  }

  async findAllByCourse(courseId: number): Promise<Section[]> {
    return await this.sectionsRepository.find({
      where: { courseId },
      order: { orderIndex: 'ASC' },
      relations: ['lessons'],
    });
  }

  async findOne(id: number, userId: number): Promise<Section> {
    const section = await this.sectionsRepository.findOne({
      where: { id },
      relations: ['course', 'course.instructor'],
    });

    if (!section) {
      throw new NotFoundException('Section not found');
    }

    return section;
  }

  async update(id: number, updateSectionDto: UpdateSectionDto, userId: number): Promise<Section> {
    const section = await this.sectionsRepository.findOne({
      where: { id },
      relations: ['course', 'course.instructor'],
    });

    if (!section) {
      throw new NotFoundException('Section not found');
    }

    // Check if user is the instructor
    if (section.course.instructor.id !== userId) {
      throw new ForbiddenException('You are not authorized to update this section');
    }

    Object.assign(section, updateSectionDto);
    return await this.sectionsRepository.save(section);
  }

  async remove(id: number, userId: number): Promise<void> {
    const section = await this.sectionsRepository.findOne({
      where: { id },
      relations: ['course', 'course.instructor'],
    });

    if (!section) {
      throw new NotFoundException('Section not found');
    }

    if (section.course.instructor.id !== userId) {
      throw new ForbiddenException('You are not authorized to delete this section');
    }

    await this.sectionsRepository.remove(section);
  }
}