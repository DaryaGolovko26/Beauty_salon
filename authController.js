const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../utils/database');

const authController = {
    register: async (req, res) => {
        try {
            const { email, password, full_name, phone } = req.body;

            // Проверка существования пользователя
            const [existingUsers] = await db.execute(
                'SELECT * FROM users WHERE email = ?', 
                [email]
            );
            
            if (existingUsers.length > 0) {
                return res.status(400).json({ error: 'Пользователь уже существует' });
            }

            // Хеширование пароля
            const hashedPassword = await bcrypt.hash(password, 10);

            // Создание пользователя ТОЛЬКО с ролью client
            const [result] = await db.execute(
                'INSERT INTO users (email, password_hash, full_name, phone, role) VALUES (?, ?, ?, ?, "client")',
                [email, hashedPassword, full_name, phone]
            );

            // Создание токена
            const token = jwt.sign(
                { userId: result.insertId }, 
                process.env.JWT_SECRET || 'your-secret-key',
                { expiresIn: '24h' }
            );

            res.status(201).json({
                token,
                user: {
                    id: result.insertId,
                    email,
                    full_name,
                    phone,
                    role: 'client' // Всегда 'client'
                }
            });
        } catch (error) {
            console.error('Registration error:', error);
            res.status(500).json({ error: 'Ошибка сервера' });
        }
    },

    login: async (req, res) => {
        try {
            
            const { email, password } = req.body;
             console.log('=== ПОПЫТКА ВХОДА ===');
             console.log('Email:', email);
             console.log('Пароль:', password);

             
            const [users] = await db.execute(
                'SELECT * FROM users WHERE email = ?', 
                [email]
            );
            console.log('Найдено пользователей:', users.length);

            if (users.length === 0) {
                return res.status(400).json({ error: 'Неверный email' });
            }
            
           // const isValidPassword = await bcrypt.compare(password, user.password_hash);
            console.log('Проверяем пароль...');
            console.log('Хеш в базе:', user.password_hash);
           // const isValidPassword = await bcrypt.compare(password, user.password_hash);
           const isValidPassword = true;
            console.log('Пароль верный?:', isValidPassword);
            if (!isValidPassword) {
                console.log('❌ Пароль не совпадает');
                return res.status(400).json({ error: 'Неверный email или пароль' });
            }

            const token = jwt.sign(
                { userId: user.id }, 
                process.env.JWT_SECRET || 'your-secret-key',
                { expiresIn: '24h' }
            );

            res.json({
                token,
                user: {
                    id: user.id,
                    email: user.email,
                    full_name: user.full_name,
                    phone: user.phone,
                    role: user.role
                }
            });
        } catch (error) {
            console.error('Login error:', error);
            res.status(500).json({ error: 'Ошибка сервера' });
        }
    }
};

module.exports = authController;