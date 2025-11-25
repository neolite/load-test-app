import { Item } from '../items/item.entity';
import { createPostgresDataSource } from './postgres.config';

const AppDataSource = createPostgresDataSource();

async function seed() {
  console.log('Starting seed...');
  
  await AppDataSource.initialize();
  const repo = AppDataSource.getRepository(Item);

  const count = await repo.count();
  if (count >= 50000) {
    console.log(`Database already has ${count} items`);
    await AppDataSource.destroy();
    return;
  }

  console.log('Inserting 50000 items...');
  
  const batchSize = 5000;
  const totalItems = 50000;

  for (let i = 0; i < totalItems; i += batchSize) {
    const items: Partial<Item>[] = [];
    
    for (let j = 0; j < batchSize && i + j < totalItems; j++) {
      items.push({
        name: `Item ${i + j + 1} - ${Math.random().toString(36).substring(7)}`,
        created_at: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000),
      });
    }
    
    await repo.insert(items);
    console.log(`Inserted ${i + items.length} / ${totalItems}`);
  }

  console.log('Seed completed!');
  await AppDataSource.destroy();
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
