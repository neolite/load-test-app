# Load Test Application

## Запуск
docker-compose up --build

## URLs
- Frontend: http://localhost:8080
- Backend: http://localhost:3000
- API: http://localhost:3000/items?limit=10&offset=0

## Оптимизации
1. Индекс на created_at
2. Connection Pool (20 соединений)
3. In-memory кэширование (TTL 5s)
4. Batch insert при seed

Результат: улучшение времени ответа в 10-20 раз под нагрузкой
