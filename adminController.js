const db = require('../utils/database');
const bcrypt = require('bcrypt');

const adminController = {
    // CRUD для услуг
    getAllServices: async (req, res) => {
        try {
            const [services] = await db.execute('SELECT * FROM services');
            res.json(services);
        } catch (error) {
            res.status(500).json({ error: 'Ошибка получения услуг' });
        }
    },

    createService: async (req, res) => {
        try {
            const { name, description, price, duration_minutes } = req.body;
            const [result] = await db.execute(
                'INSERT INTO services (name, description, price, duration_minutes) VALUES (?, ?, ?, ?)',
                [name, description, price, duration_minutes]
            );
            res.status(201).json({ id: result.insertId, message: 'Услуга создана' });
        } catch (error) {
            res.status(500).json({ error: 'Ошибка создания услуги' });
        }
    },

    updateService: async (req, res) => {
        try {
            const { id } = req.params;
            const { name, description, price, duration_minutes, is_active } = req.body;
            
            await db.execute(
                'UPDATE services SET name = ?, description = ?, price = ?, duration_minutes = ?, is_active = ? WHERE id = ?',
                [name, description, price, duration_minutes, is_active, id]
            );
            res.json({ message: 'Услуга обновлена' });
        } catch (error) {
            res.status(500).json({ error: 'Ошибка обновления услуги' });
        }
    },

    deleteService: async (req, res) => {
        try {
            const { id } = req.params;
            await db.execute('DELETE FROM services WHERE id = ?', [id]);
            res.json({ message: 'Услуга удалена' });
        } catch (error) {
            res.status(500).json({ error: 'Ошибка удаления услуги' });
        }
    },

    // CRUD для пользователей
    getAllUsers: async (req, res) => {
        try {
            const [users] = await db.execute('SELECT id, email, full_name, phone, role, created_at FROM users');
            res.json(users);
        } catch (error) {
            res.status(500).json({ error: 'Ошибка получения пользователей' });
        }
    },

    createUser: async (req, res) => {
        try {
            const { email, password, full_name, phone, role } = req.body;

            // Проверка существования пользователя
            const [existingUsers] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
            if (existingUsers.length > 0) {
                return res.status(400).json({ error: 'Пользователь с таким email уже существует' });
            }

            // Хеширование пароля
            const hashedPassword = await bcrypt.hash(password, 10);

            // Создание пользователя
            await db.execute(
                'INSERT INTO users (email, password_hash, full_name, phone, role) VALUES (?, ?, ?, ?, ?)',
                [email, hashedPassword, full_name, phone, role]
            );

            res.status(201).json({ message: 'Пользователь успешно создан' });
        } catch (error) {
            console.error('Create user error:', error);
            res.status(500).json({ error: 'Ошибка создания пользователя' });
        }
    },

    updateUser: async (req, res) => {
        try {
            const { id } = req.params;
            const { email, full_name, phone, role } = req.body;
            
            await db.execute(
                'UPDATE users SET email = ?, full_name = ?, phone = ?, role = ? WHERE id = ?',
                [email, full_name, phone, role, id]
            );
            res.json({ message: 'Пользователь обновлен' });
        } catch (error) {
            res.status(500).json({ error: 'Ошибка обновления пользователя' });
        }
    },

    deleteUser: async (req, res) => {
        try {
            const { id } = req.params;
            await db.execute('DELETE FROM users WHERE id = ?', [id]);
            res.json({ message: 'Пользователь удален' });
        } catch (error) {
            res.status(500).json({ error: 'Ошибка удаления пользователя' });
        }
    },

    // CRUD для мастеров
    getAllMasters: async (req, res) => {
        try {
            const [masters] = await db.execute(`
                SELECT m.*, u.email, u.full_name, u.phone 
                FROM masters m 
                JOIN users u ON m.user_id = u.id
            `);
            res.json(masters);
        } catch (error) {
            res.status(500).json({ error: 'Ошибка получения мастеров' });
        }
    },

    createMaster: async (req, res) => {
        try {
            const { email, password, full_name, phone, specialization, work_experience, is_active = true } = req.body;

            // Проверка существования пользователя
            const [existingUsers] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
            if (existingUsers.length > 0) {
                return res.status(400).json({ error: 'Пользователь с таким email уже существует' });
            }

            // Хеширование пароля
            const hashedPassword = await bcrypt.hash(password, 10);

            // Создание пользователя с ролью master
            const [userResult] = await db.execute(
                'INSERT INTO users (email, password_hash, full_name, phone, role) VALUES (?, ?, ?, ?, "master")',
                [email, hashedPassword, full_name, phone]
            );

            // Создание записи мастера
            await db.execute(
                'INSERT INTO masters (user_id, specialization, work_experience, is_active) VALUES (?, ?, ?, ?)',
                [userResult.insertId, specialization, work_experience || 0, is_active]
            );

            res.status(201).json({ message: 'Мастер успешно создан' });
        } catch (error) {
            console.error('Create master error:', error);
            res.status(500).json({ error: 'Ошибка создания мастера' });
        }
    },

    updateMaster: async (req, res) => {
        try {
            const { id } = req.params;
            const { email, full_name, phone, specialization, work_experience, is_active } = req.body;

            console.log('Updating master:', id, req.body);

            // Получаем данные мастера
            const [masters] = await db.execute(`
                SELECT m.*, u.email, u.full_name, u.phone 
                FROM masters m 
                JOIN users u ON m.user_id = u.id 
                WHERE m.id = ?
            `, [id]);
            
            if (masters.length === 0) {
                return res.status(404).json({ error: 'Мастер не найден' });
            }

            const master = masters[0];
            const userId = master.user_id;

            // Обновляем данные пользователя
            await db.execute(
                'UPDATE users SET email = ?, full_name = ?, phone = ? WHERE id = ?',
                [email, full_name, phone, userId]
            );

            // Обновляем данные мастера
            await db.execute(
                'UPDATE masters SET specialization = ?, work_experience = ?, is_active = ? WHERE id = ?',
                [specialization, work_experience, is_active, id]
            );

            res.json({ message: 'Мастер обновлен' });
        } catch (error) {
            console.error('Update master error:', error);
            res.status(500).json({ error: 'Ошибка обновления мастера: ' + error.message });
        }
    },

    deleteMaster: async (req, res) => {
        try {
            const { id } = req.params;
            
            // Получаем user_id мастера
            const [master] = await db.execute('SELECT user_id FROM masters WHERE id = ?', [id]);
            if (master.length === 0) {
                return res.status(404).json({ error: 'Мастер не найден' });
            }
            
            const userId = master[0].user_id;
            
            // Удаляем мастера и пользователя
            await db.execute('DELETE FROM masters WHERE id = ?', [id]);
            await db.execute('DELETE FROM users WHERE id = ?', [userId]);
            
            res.json({ message: 'Мастер удален' });
        } catch (error) {
            console.error('Delete master error:', error);
            res.status(500).json({ error: 'Ошибка удаления мастера' });
        }
    },

    // CRUD для записей
    getAllAppointments: async (req, res) => {
        try {
            const [appointments] = await db.execute(`
                SELECT a.*, 
                       c.full_name as client_name,
                       m.id as master_id, 
                       u.full_name as master_name,
                       s.name as service_name,
                       s.price as service_price
                FROM appointments a
                JOIN users c ON a.client_id = c.id
                JOIN masters m ON a.master_id = m.id
                JOIN users u ON m.user_id = u.id
                JOIN services s ON a.service_id = s.id
                ORDER BY a.appointment_date, a.appointment_time
            `);
            res.json(appointments);
        } catch (error) {
            res.status(500).json({ error: 'Ошибка получения записей' });
        }
    },
    
    createAppointment: async (req, res) => {
    try {
        const { client_id, master_id, service_id, appointment_date, appointment_time, status = 'booked' } = req.body;

        // Получаем информацию об услуге для проверки длительности
        const [services] = await db.execute('SELECT * FROM services WHERE id = ?', [service_id]);
        if (services.length === 0) {
            return res.status(400).json({ error: 'Услуга не найдена' });
        }
        const service = services[0];

        // Проверяем доступность мастера
        const [schedule] = await db.execute(
            'SELECT * FROM master_schedule WHERE master_id = ? AND date = ?',
            [master_id, appointment_date]
        );

        if (schedule.length === 0) {
            return res.status(400).json({ error: 'Мастер не работает в этот день' });
        }

        const workDay = schedule[0];
        const appointmentTime = new Date(`1970-01-01T${appointment_time}`);
        const workStart = new Date(`1970-01-01T${workDay.start_time}`);
        const workEnd = new Date(`1970-01-01T${workDay.end_time}`);
        const appointmentEnd = new Date(appointmentTime.getTime() + service.duration_minutes * 60000);

        // Проверяем, что запись в пределах рабочего дня
        if (appointmentTime < workStart || appointmentEnd > workEnd) {
            return res.status(400).json({ 
                error: 'Время записи выходит за пределы рабочего дня мастера' 
            });
        }

        // Проверяем пересечения с существующими записями
        const [existingAppointments] = await db.execute(`
            SELECT a.*, s.duration_minutes 
            FROM appointments a 
            JOIN services s ON a.service_id = s.id 
            WHERE a.master_id = ? AND a.appointment_date = ? AND a.status != 'cancelled'
        `, [master_id, appointment_date]);

        for (let appointment of existingAppointments) {
            const existingStart = new Date(`1970-01-01T${appointment.appointment_time}`);
            const existingEnd = new Date(existingStart.getTime() + appointment.duration_minutes * 60000);

            if ((appointmentTime < existingEnd && appointmentEnd > existingStart)) {
                return res.status(400).json({ 
                    error: 'Время пересекается с существующей записью' 
                });
            }
        }

        // Создание записи
        const [result] = await db.execute(
            'INSERT INTO appointments (client_id, master_id, service_id, appointment_date, appointment_time, status) VALUES (?, ?, ?, ?, ?, ?)',
            [client_id, master_id, service_id, appointment_date, appointment_time, status]
        );

        res.status(201).json({ id: result.insertId, message: 'Запись создана' });
    } catch (error) {
        console.error('Create appointment error:', error);
        res.status(500).json({ error: 'Ошибка создания записи' });
    }
},

    updateAppointment: async (req, res) => {
        try {
            const { id } = req.params;
            const { master_id, service_id, appointment_date, appointment_time, status } = req.body;
            
            await db.execute(
                'UPDATE appointments SET master_id = ?, service_id = ?, appointment_date = ?, appointment_time = ?, status = ? WHERE id = ?',
                [master_id, service_id, appointment_date, appointment_time, status, id]
            );
            res.json({ message: 'Запись обновлена' });
        } catch (error) {
            res.status(500).json({ error: 'Ошибка обновления записи' });
        }
    },

    deleteAppointment: async (req, res) => {
        try {
            const { id } = req.params;
            await db.execute('DELETE FROM appointments WHERE id = ?', [id]);
            res.json({ message: 'Запись удалена' });
        } catch (error) {
            res.status(500).json({ error: 'Ошибка удаления записи' });
        }
    },

    // СОЗДАНИЕ АДМИНИСТРАТОРА
    createAdmin: async (req, res) => {
        try {
            const { email, password, full_name, phone } = req.body;

            // Проверка существования пользователя
            const [existingUsers] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
            if (existingUsers.length > 0) {
                return res.status(400).json({ error: 'Пользователь уже существует' });
            }

            // Хеширование пароля
            const hashedPassword = await bcrypt.hash(password, 10);

            // Создание пользователя с ролью admin
            await db.execute(
                'INSERT INTO users (email, password_hash, full_name, phone, role) VALUES (?, ?, ?, ?, "admin")',
                [email, hashedPassword, full_name, phone]
            );

            res.status(201).json({ message: 'Администратор успешно создан' });
        } catch (error) {
            console.error('Create admin error:', error);
            res.status(500).json({ error: 'Ошибка создания администратора' });
        }
    },

    // Добавьте в adminController.js
checkMasterAvailability: async (req, res) => {
    try {
        const { master_id, date, time, duration_minutes } = req.body;

        // Получаем график работы мастера на эту дату
        const [schedule] = await db.execute(
            'SELECT * FROM master_schedule WHERE master_id = ? AND date = ?',
            [master_id, date]
        );

        if (schedule.length === 0) {
            return res.json({ available: false, reason: 'Мастер не работает в этот день' });
        }

        const workDay = schedule[0];
        const appointmentTime = new Date(`1970-01-01T${time}`);
        const workStart = new Date(`1970-01-01T${workDay.start_time}`);
        const workEnd = new Date(`1970-01-01T${workDay.end_time}`);
        
        // Расчет времени окончания услуги
        const appointmentEnd = new Date(appointmentTime.getTime() + duration_minutes * 60000);

        // Проверяем, что запись в пределах рабочего дня
        if (appointmentTime < workStart || appointmentEnd > workEnd) {
            return res.json({ 
                available: false, 
                reason: 'Время записи выходит за пределы рабочего дня мастера' 
            });
        }

        // Проверяем пересечения с существующими записями
        const [existingAppointments] = await db.execute(`
            SELECT a.*, s.duration_minutes 
            FROM appointments a 
            JOIN services s ON a.service_id = s.id 
            WHERE a.master_id = ? AND a.appointment_date = ? AND a.status != 'cancelled'
        `, [master_id, date]);

        for (let appointment of existingAppointments) {
            const existingStart = new Date(`1970-01-01T${appointment.appointment_time}`);
            const existingEnd = new Date(existingStart.getTime() + appointment.duration_minutes * 60000);

            // Проверяем пересечение временных интервалов
            if ((appointmentTime < existingEnd && appointmentEnd > existingStart)) {
                return res.json({ 
                    available: false, 
                    reason: 'Время пересекается с существующей записью' 
                });
            }
        }

        res.json({ available: true });
    } catch (error) {
        console.error('Check availability error:', error);
        res.status(500).json({ error: 'Ошибка проверки доступности' });
    }
},

// CRUD для графика работы
getAllSchedule: async (req, res) => {
    try {
        const { master_id, date_from, date_to } = req.query;
        
        let query = `
            SELECT ms.*, u.full_name as master_name 
            FROM master_schedule ms 
            JOIN masters m ON ms.master_id = m.id 
            JOIN users u ON m.user_id = u.id 
            WHERE 1=1
        `;
        const params = [];
        
        if (master_id) {
            query += ' AND ms.master_id = ?';
            params.push(master_id);
        }
        
        if (date_from) {
            query += ' AND ms.date >= ?';
            params.push(date_from);
        }
        
        if (date_to) {
            query += ' AND ms.date <= ?';
            params.push(date_to);
        }
        
        query += ' ORDER BY ms.date, ms.start_time';
        
        const [schedule] = await db.execute(query, params);
        res.json(schedule);
    } catch (error) {
        res.status(500).json({ error: 'Ошибка получения графика' });
    }
},

createSchedule: async (req, res) => {
    try {
        const { master_id, date, start_time, end_time } = req.body;

        // Проверяем, нет ли уже графика на эту дату
        const [existingSchedule] = await db.execute(
            'SELECT * FROM master_schedule WHERE master_id = ? AND date = ?',
            [master_id, date]
        );

        if (existingSchedule.length > 0) {
            return res.status(400).json({ error: 'График на эту дату уже существует' });
        }

        const [result] = await db.execute(
            'INSERT INTO master_schedule (master_id, date, start_time, end_time) VALUES (?, ?, ?, ?)',
            [master_id, date, start_time, end_time]
        );

        res.status(201).json({ id: result.insertId, message: 'График создан' });
    } catch (error) {
        console.error('Create schedule error:', error);
        res.status(500).json({ error: 'Ошибка создания графика' });
    }
},

updateSchedule: async (req, res) => {
    try {
        const { id } = req.params;
        const { master_id, date, start_time, end_time } = req.body;

        await db.execute(
            'UPDATE master_schedule SET master_id = ?, date = ?, start_time = ?, end_time = ? WHERE id = ?',
            [master_id, date, start_time, end_time, id]
        );

        res.json({ message: 'График обновлен' });
    } catch (error) {
        console.error('Update schedule error:', error);
        res.status(500).json({ error: 'Ошибка обновления графика' });
    }
},

deleteSchedule: async (req, res) => {
    try {
        const { id } = req.params;
        await db.execute('DELETE FROM master_schedule WHERE id = ?', [id]);
        res.json({ message: 'График удален' });
    } catch (error) {
        console.error('Delete schedule error:', error);
        res.status(500).json({ error: 'Ошибка удаления графика' });
    }
}
};





module.exports = adminController;