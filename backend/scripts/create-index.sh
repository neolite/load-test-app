#!/bin/sh
set -e

cd "$(dirname "$0")/.." || exit 1

node <<'NODE'
const { Client } = require('pg');

const host = process.env.DATABASE_HOST || 'localhost';
const port = parseInt(process.env.DATABASE_PORT || '5432', 10);
const user = process.env.DATABASE_USER || 'postgres';
const password = process.env.DATABASE_PASSWORD || 'postgres';
const database = process.env.DATABASE_NAME || 'loadtest';

const maxAttempts = 5;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function ensureIndex() {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const client = new Client({ host, port, user, password, database });

    try {
      console.log(`Ensuring index (attempt ${attempt}/${maxAttempts})...`);
      await client.connect();
      await client.query('CREATE INDEX IF NOT EXISTS idx_items_created_at ON items (created_at DESC)');
      console.log('Index idx_items_created_at ensured.');
      await client.end();
      return;
    } catch (error) {
      await client.end().catch(() => {});
      if (attempt === maxAttempts) {
        throw error;
      }

      console.log(`Index creation failed: ${error.message}. Retrying in 2s...`);
      await pause(2000);
    }
  }
}

ensureIndex().catch((error) => {
  console.error('Failed to ensure index:', error);
  process.exit(1);
});
NODE
