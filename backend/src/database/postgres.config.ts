import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { DataSource, DataSourceOptions } from 'typeorm';
import { Item } from '../items/item.entity';

const parsePort = (port?: string) => {
  const parsed = parseInt(port ?? '', 10);
  return Number.isNaN(parsed) ? 5432 : parsed;
};

export const postgresBaseConfig: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DATABASE_HOST || 'localhost',
  port: parsePort(process.env.DATABASE_PORT),
  username: process.env.DATABASE_USER || 'postgres',
  password: process.env.DATABASE_PASSWORD || 'postgres',
  database: process.env.DATABASE_NAME || 'loadtest',
  entities: [Item],
  synchronize: true,
  extra: {
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  },
};

export const postgresConfig: TypeOrmModuleOptions = postgresBaseConfig;

export const createPostgresDataSource = () => new DataSource(postgresBaseConfig);
