import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm'; // THÊM IsNull
import { Category } from './entities/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { FilterCategoryDto } from './dto/filter-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private categoriesRepository: Repository<Category>,
  ) {}

  async create(createCategoryDto: CreateCategoryDto): Promise<Category> {
    // Generate slug
    const slug = createCategoryDto.slug || 
      createCategoryDto.name.toLowerCase()
        .replace(/[^\w\s]/gi, '')
        .replace(/\s+/g, '-');
    
    // Check if slug exists
    const existing = await this.categoriesRepository.findOne({ where: { slug } });
    if (existing) {
      throw new ConflictException('Category with this slug already exists');
    }

    const category = this.categoriesRepository.create({
      ...createCategoryDto,
      slug,
    });

    // Handle parent relation if parentId provided
    if (createCategoryDto.parentId) {
      const parent = await this.categoriesRepository.findOne({ 
        where: { id: createCategoryDto.parentId } 
      });
      if (parent) {
        category.parent = parent;
      }
    }

    return await this.categoriesRepository.save(category);
  }

  async findAll(filterDto?: FilterCategoryDto): Promise<Category[]> {
    // SIMPLE VERSION - bỏ filter phức tạp
    return await this.categoriesRepository.find({
      relations: ['parent', 'courses'],
      order: { name: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Category> {
    const category = await this.categoriesRepository.findOne({ 
      where: { id },
      relations: ['parent', 'courses'],
    });

    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    return category;
  }

  async findOneBySlug(slug: string): Promise<Category> {
    const category = await this.categoriesRepository.findOne({ 
      where: { slug },
      relations: ['parent', 'courses'],
    });

    if (!category) {
      throw new NotFoundException(`Category with slug ${slug} not found`);
    }

    return category;
  }

  async update(id: number, updateCategoryDto: UpdateCategoryDto): Promise<Category> {
    const category = await this.findOne(id);

    // Handle slug update if name changed
    if (updateCategoryDto.name && updateCategoryDto.name !== category.name) {
      const newSlug = updateCategoryDto.name.toLowerCase()
        .replace(/[^\w\s]/gi, '')
        .replace(/\s+/g, '-');
      
      // Check slug conflict
      const existing = await this.categoriesRepository.findOne({ 
        where: { slug: newSlug } 
      });
      
      if (existing && existing.id !== id) {
        throw new ConflictException('Category with this slug already exists');
      }
      
      category.slug = newSlug;
      category.name = updateCategoryDto.name;
    }

    // Update other fields
    if (updateCategoryDto.description !== undefined) {
      category.description = updateCategoryDto.description;
    }
    if (updateCategoryDto.isActive !== undefined) {
      category.isActive = updateCategoryDto.isActive;
    }
    if (updateCategoryDto.icon !== undefined) {
      category.icon = updateCategoryDto.icon;
    }
    if (updateCategoryDto.imageUrl !== undefined) {
      category.imageUrl = updateCategoryDto.imageUrl;
    }

    // Handle parent update
    if (updateCategoryDto.parentId !== undefined) {
      if (updateCategoryDto.parentId === null || updateCategoryDto.parentId === 0) {
        category.parent = null;
      } else {
        const parent = await this.categoriesRepository.findOne({ 
          where: { id: updateCategoryDto.parentId } 
        });
        if (parent) {
          // Prevent circular reference
          if (parent.id === id) {
            throw new ConflictException('Category cannot be its own parent');
          }
          category.parent = parent;
        }
      }
    }

    return await this.categoriesRepository.save(category);
  }

  async remove(id: number): Promise<void> {
    const category = await this.findOne(id);
    
    // Check if has children
    const children = await this.categoriesRepository.find({ 
      where: { parent: { id: category.id } } 
    });
    
    if (children.length > 0) {
      throw new ConflictException('Cannot delete category with children');
    }

    await this.categoriesRepository.remove(category);
  }

  // ✅ SỬA: Dùng IsNull() thay vì null
  async getRootCategories(): Promise<Category[]> {
    return await this.categoriesRepository.find({
      where: { parent: IsNull() }, // SỬA Ở ĐÂY
      relations: ['courses'],
      order: { name: 'ASC' },
    });
  }

  // Optional: Get children of a category
  async getChildren(parentId: number): Promise<Category[]> {
    return await this.categoriesRepository.find({
      where: { parent: { id: parentId } },
      relations: ['courses'],
      order: { name: 'ASC' },
    });
  }
}