import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Item } from './item.entity';
import { GetItemsDto } from './items.dto';

@Injectable()
export class ItemsService {
  private cache = new Map<string, { data: Item[]; timestamp: number }>();
  private readonly CACHE_TTL = 5000;

  constructor(
    @InjectRepository(Item)
    private readonly itemsRepository: Repository<Item>,
  ) {}

  async findAll(dto: GetItemsDto): Promise<{ items: Item[]; total: number }> {
    const { limit, offset } = dto;
    const cacheKey = `items_${limit}_${offset}`;

    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return { items: cached.data, total: cached.data.length };
    }

    const items = await this.itemsRepository
      .createQueryBuilder('item')
      .select(['item.id', 'item.name', 'item.created_at'])
      .orderBy('item.created_at', 'DESC')
      .limit(limit)
      .offset(offset)
      .getMany();

    this.cache.set(cacheKey, { data: items, timestamp: Date.now() });

    return { items, total: items.length };
  }
}
