#!/usr/bin/env bash

# Базовый адрес сервера (по умолчанию порт 5000)
BASE_URL="${1:-http://localhost:5000/api/contacts}"

echo "=================================================="
echo "0. НАПОЛНЕНИЕ БАЗЫ: ДОБАВЛЕНИЕ 10 КОНТАКТОВ"
echo "=================================================="

CONTACTS=(
  '{"name": "Алексей Поставщик (Базилик)", "phone": "+7-913-111-22-33", "email": "alex.basil@cookblog.ru"}'
  '{"name": "Мария Сыроварня", "phone": "+7-913-222-33-44", "email": "maria.cheese@cookblog.ru"}'
  '{"name": "Дмитрий Фермер (Томаты)", "phone": "+7-913-333-44-55", "email": "dmitry.farm@cookblog.ru"}'
  '{"name": "Елена Кондитер", "phone": "+7-913-444-55-66", "email": "elena.sweet@cookblog.ru"}'
  '{"name": "Игорь Оливковое масло", "phone": "+7-913-555-66-77", "email": "igor.olive@cookblog.ru"}'
  '{"name": "Анна Медовая", "phone": "+7-913-666-77-88", "email": "anna.honey@cookblog.ru"}'
  '{"name": "Сергей Пекарь", "phone": "+7-913-777-88-99", "email": "sergey.baker@cookblog.ru"}'
  '{"name": "Ольга Специи", "phone": "+7-913-888-99-00", "email": "olga.spice@cookblog.ru"}'
  '{"name": "Павел Кофейня", "phone": "+7-913-999-00-11", "email": "pavel.coffee@cookblog.ru"}'
  '{"name": "Наталья Ягоды Сибири", "phone": "+7-913-000-11-22", "email": "natalia.berry@cookblog.ru"}'
)

for item in "${CONTACTS[@]}"; do
  curl -s -X POST "$BASE_URL" \
    -H "Content-Type: application/json" \
    -d "$item"
  echo ""
done

echo -e "\n=================================================="
echo "ЗАПУСК ТЕСТОВ CRUD API: $BASE_URL"
echo "=================================================="

echo -e "\n--- 1. GET: Список по умолчанию (ожидается 200 OK) ---"
curl -s -i "$BASE_URL"
echo ""

echo -e "\n--- 2. GET: Пагинация page=2, limit=2 (ожидается 200 OK) ---"
curl -s -i "$BASE_URL?page=2&limit=2"
echo ""

echo -e "\n--- 3. GET: Поиск q=Мария (ожидается 200 OK) ---"
curl -s -i --get --data-urlencode "q=Мария" "$BASE_URL"
echo ""

echo -e "\n--- 4. GET: Некорректные параметры page=-1&limit=0 (ожидается 400 Bad Request) ---"
curl -s -i "$BASE_URL?page=-1&limit=0"
echo ""

echo -e "\n--- 5. POST: Создание нового контакта (ожидается 201 Created) ---"
CREATE_RESP=$(curl -s -i -X POST "$BASE_URL" \
  -H "Content-Type: application/json" \
  -d '{"name": "Тестовый Контакт", "phone": "+7-913-123-45-67", "email": "test@cookblog.ru"}')
echo "$CREATE_RESP"
echo ""

# Извлекаем id созданного контакта из JSON-ответа
NEW_ID=$(echo "$CREATE_RESP" | grep -o '"id"[[:space:]]*:[[:space:]]*[0-9]*' | grep -o '[0-9]*' | head -n 1)
NEW_ID="${NEW_ID:-11}"

echo -e "\n--- 6. POST: Ошибка валидации — пустое имя (ожидается 400 Bad Request) ---"
curl -s -i -X POST "$BASE_URL" \
  -H "Content-Type: application/json" \
  -d '{"name": "   ", "phone": "+7-913-777-88-99", "email": "anna@cookblog.ru"}'
echo ""

echo -e "\n--- 7. PUT: Частичное обновление контакта id=$NEW_ID (ожидается 200 OK) ---"
curl -s -i -X PUT "$BASE_URL/$NEW_ID" \
  -H "Content-Type: application/json" \
  -d '{"phone": "+7-999-000-11-22"}'
echo ""

echo -e "\n--- 8. PUT: Полное обновление контакта id=$NEW_ID (ожидается 200 OK) ---"
curl -s -i -X PUT "$BASE_URL/$NEW_ID" \
  -H "Content-Type: application/json" \
  -d '{"name": "Тест (Обновлён)", "phone": "+7-999-111-22-33", "email": "test.new@cookblog.ru"}'
echo ""

echo -e "\n--- 9. PUT: Несуществующий контакт id=99999 (ожидается 404 Not Found) ---"
curl -s -i -X PUT "$BASE_URL/99999" \
  -H "Content-Type: application/json" \
  -d '{"name": "Никто"}'
echo ""

echo -e "\n--- 10. DELETE: Удаление тестового контакта id=$NEW_ID (ожидается 200 OK) ---"
curl -s -i -X DELETE "$BASE_URL/$NEW_ID"
echo ""

echo -e "\n--- 11. DELETE: Повторное удаление id=$NEW_ID (ожидается 404 Not Found) ---"
curl -s -i -X DELETE "$BASE_URL/$NEW_ID"
echo ""

echo "=================================================="
echo "ТЕСТИРОВАНИЕ ЗАВЕРШЕНО (10 добавленных контактов остались в БД)"
echo "=================================================="
