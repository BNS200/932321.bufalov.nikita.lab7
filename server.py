from flask import Flask, jsonify, request, render_template, send_from_directory
import sqlite3
import os

server = Flask(__name__, static_folder='static', template_folder='templates')
DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'contacts.db')


def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_db_connection() as conn:
        conn.execute('''
            CREATE TABLE IF NOT EXISTS contacts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                phone TEXT NOT NULL,
                email TEXT NOT NULL
            )
        ''')
        count = conn.execute('SELECT COUNT(*) FROM contacts').fetchone()[0]
        if count == 0:
            seed_contacts = [
                ("Алексей Поставщик (Базилик)", "+7-913-111-22-33", "alex.basil@cookblog.ru"),
                ("Мария Сыроварня", "+7-913-222-33-44", "maria.cheese@cookblog.ru"),
                ("Дмитрий Фермер (Томаты)", "+7-913-333-44-55", "dmitry.farm@cookblog.ru"),
                ("Елена Кондитер", "+7-913-444-55-66", "elena.sweet@cookblog.ru"),
                ("Игорь Оливковое масло", "+7-913-555-66-77", "igor.olive@cookblog.ru"),
            ]
            conn.executemany(
                'INSERT INTO contacts (name, phone, email) VALUES (?, ?, ?)',
                seed_contacts
            )
        conn.commit()


#HTML-страницы и Service Worker

@server.route('/')
def index():
    return render_template('index.html')


@server.route('/about')
def about():
    return render_template('about.html')


@server.route('/service_worker.js')
def service_worker():
    return send_from_directory('static', 'service_worker.js', mimetype='application/javascript')


#CRUD API для сущности contacts

@server.route('/api/contacts', methods=['GET'])
def get_contacts():
    q = request.args.get('q', default='', type=str).strip()
    page_raw = request.args.get('page', default='1')
    limit_raw = request.args.get('limit', default='10')

    try:
        page = int(page_raw)
        limit = int(limit_raw)
    except ValueError:
        return jsonify({"error": "Параметры page и limit должны быть целыми числами"}), 400

    if limit < 0:
        return jsonify({"error": "Параметр limit не может быть отрицательным"}), 400
    if limit == 0:
        return jsonify({"error": "Параметр limit должен быть больше 0"}), 400
    if page < 1:
        return jsonify({"error": "Параметр page должен быть >= 1"}), 400

    offset = (page - 1) * limit

    with get_db_connection() as conn:
        if q:
            pattern = f"%{q}%"
            where_clause = "WHERE name LIKE ? OR phone LIKE ? OR email LIKE ?"
            params = (pattern, pattern, pattern)

            total = conn.execute(
                f"SELECT COUNT(*) FROM contacts {where_clause}",
                params
            ).fetchone()[0]

            rows = conn.execute(
                f"SELECT id, name, phone, email FROM contacts {where_clause} ORDER BY id DESC LIMIT ? OFFSET ?",
                (*params, limit, offset)
            ).fetchall()
        else:
            total = conn.execute("SELECT COUNT(*) FROM contacts").fetchone()[0]
            rows = conn.execute(
                "SELECT id, name, phone, email FROM contacts ORDER BY id DESC LIMIT ? OFFSET ?",
                (limit, offset)
            ).fetchall()

    items = [dict(row) for row in rows]
    return jsonify({
        "items": items,
        "total": total,
        "page": page,
        "limit": limit
    })


@server.route('/api/contacts', methods=['POST'])
def create_contact():
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Ожидается JSON в теле запроса"}), 400

    name = data.get('name')
    phone = data.get('phone')
    email = data.get('email')

    if not isinstance(name, str) or not name.strip():
        return jsonify({"error": "Поле 'name' обязательно"}), 400
    if not isinstance(phone, str) or not phone.strip():
        return jsonify({"error": "Поле 'phone' обязательно"}), 400
    if not isinstance(email, str) or not email.strip():
        return jsonify({"error": "Поле 'email' обязательно"}), 400

    with get_db_connection() as conn:
        cursor = conn.execute(
            'INSERT INTO contacts (name, phone, email) VALUES (?, ?, ?)',
            (name.strip(), phone.strip(), email.strip())
        )
        new_id = cursor.lastrowid
        conn.commit()
        created = conn.execute(
            'SELECT id, name, phone, email FROM contacts WHERE id = ?',
            (new_id,)
        ).fetchone()

    return jsonify(dict(created)), 201


@server.route('/api/contacts/<int:contact_id>', methods=['PUT'])
def update_contact(contact_id):
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Ожидается JSON в теле запроса"}), 400

    with get_db_connection() as conn:
        existing = conn.execute(
            'SELECT id, name, phone, email FROM contacts WHERE id = ?',
            (contact_id,)
        ).fetchone()

        if not existing:
            return jsonify({"error": f"Контакт с id={contact_id} не найден"}), 404

        name = data.get('name', existing['name'])
        phone = data.get('phone', existing['phone'])
        email = data.get('email', existing['email'])

        if not isinstance(name, str) or not name.strip():
            return jsonify({"error": "Поле 'name' не может быть пустым"}), 400
        if not isinstance(phone, str) or not phone.strip():
            return jsonify({"error": "Поле 'phone' не может быть пустым"}), 400
        if not isinstance(email, str) or not email.strip():
            return jsonify({"error": "Поле 'email' не может быть пустым"}), 400

        conn.execute(
            'UPDATE contacts SET name = ?, phone = ?, email = ? WHERE id = ?',
            (name.strip(), phone.strip(), email.strip(), contact_id)
        )
        conn.commit()
        updated = conn.execute(
            'SELECT id, name, phone, email FROM contacts WHERE id = ?',
            (contact_id,)
        ).fetchone()

    return jsonify(dict(updated))


@server.route('/api/contacts/<int:contact_id>', methods=['DELETE'])
def delete_contact(contact_id):
    with get_db_connection() as conn:
        cursor = conn.execute('DELETE FROM contacts WHERE id = ?', (contact_id,))
        conn.commit()
        if cursor.rowcount == 0:
            return jsonify({"error": f"Контакт с id={contact_id} не найден"}), 404

    return jsonify({"deleted": True, "id": contact_id})


#API задач

tasks = [
    {"id": 1, "title": "Купить базилик", "completed": False},
    {"id": 2, "title": "Сварить пасту", "completed": False},
    {"id": 3, "title": "Испечь хачапури", "completed": True},
]
next_id = 4


@server.route('/api/tasks', methods=['GET'])
def get_tasks():
    completed_param = request.args.get('completed')
    if completed_param is None:
        return jsonify(tasks)

    if completed_param.lower() in ('true', '1', 'yes'):
        filtered = [t for t in tasks if t['completed'] is True]
    elif completed_param.lower() in ('false', '0', 'no'):
        filtered = [t for t in tasks if t['completed'] is False]
    else:
        return jsonify({"error": "Параметр completed должен быть true или false"}), 400

    return jsonify(filtered)


@server.route('/api/tasks', methods=['POST'])
def add_task():
    global next_id
    data = request.get_json(silent=True)

    if not data or not isinstance(data.get('title'), str) or not data['title'].strip():
        return jsonify({"error": "Поле 'title' обязательно и не может быть пустым"}), 400

    new_task = {
        "id": next_id,
        "title": data['title'].strip(),
        "completed": bool(data.get('completed', False)),
    }
    next_id += 1
    tasks.append(new_task)
    return jsonify(new_task), 201


@server.route('/api/status')
def status():
    with get_db_connection() as conn:
        total = conn.execute('SELECT COUNT(*) FROM contacts').fetchone()[0]
    return jsonify({
        "status": "ok",
        "contacts_count": total,
        "tasks_count": len(tasks),
    })


init_db()

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    print(f'Сервер запущен: http://127.0.0.1:{port}')
    print(f'About: http://127.0.0.1:{port}/about')
    print(f'API контактов: http://127.0.0.1:{port}/api/contacts')
    server.json.ensure_ascii = False
    server.run(host='127.0.0.1', port=port, debug=True)
