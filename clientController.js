const db = require('../utils/database');

const clientController = {
    // Получить услуги для клиента (только активные)
    getServices: async (req, res) => {
        try {
            const [services] = await db.execute(
                'SELECT id, name, description, price, duration_minutes FROM services WHERE is_active = TRUE'
            );
            res.json(services);
        } catch (error) {
            console.error('Error getting services:', error);
            res.status(500).json({ error: 'Ошибка получения услуг' });
        }
    },

    // Получить мастеров для клиента (только публичную информацию)
    getMasters: async (req, res) => {
        try {
            const [masters] = await db.execute(`
                SELECT 
                    m.id,
                    u.full_name,
                    m.specialization,
                    m.work_experience
                FROM masters m 
                JOIN users u ON m.user_id = u.id 
                WHERE m.is_active = TRUE
            `);
            res.json(masters);
        } catch (error) {
            console.error('Error getting masters:', error);
            res.status(500).json({ error: 'Ошибка получения мастеров' });
        }
    },

    // Создать запись
    createAppointment: async (req, res) => {
        try {
            const clientId = req.user.id;
            const { master_id, service_id, appointment_date, appointment_time } = req.body;

            // Получаем информацию об услуге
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
                'INSERT INTO appointments (client_id, master_id, service_id, appointment_date, appointment_time, status) VALUES (?, ?, ?, ?, ?, "booked")',
                [clientId, master_id, service_id, appointment_date, appointment_time]
            );

            res.status(201).json({ id: result.insertId, message: 'Запись создана' });
        } catch (error) {
            console.error('Error creating appointment:', error);
            res.status(500).json({ error: 'Ошибка создания записи' });
        }
    },

    // Получить записи клиента
    getClientAppointments: async (req, res) => {
        try {
            const clientId = req.user.id;
            
            const [appointments] = await db.execute(`
                SELECT a.*, 
                       m.id as master_id, 
                       u.full_name as master_name,
                       s.name as service_name,
                       s.price as service_price
                FROM appointments a
                JOIN masters m ON a.master_id = m.id
                JOIN users u ON m.user_id = u.id
                JOIN services s ON a.service_id = s.id
                WHERE a.client_id = ?
                ORDER BY a.appointment_date DESC, a.appointment_time DESC
            `, [clientId]);
            
            res.json(appointments);
        } catch (error) {
            console.error('Error getting client appointments:', error);
            res.status(500).json({ error: 'Ошибка получения записей' });
        }
    },

    // Отменить запись
    cancelAppointment: async (req, res) => {
        try {
            const { id } = req.params;
            const clientId = req.user.id;
            
            // Проверяем, что запись принадлежит клиенту
            const [appointments] = await db.execute(
                'SELECT * FROM appointments WHERE id = ? AND client_id = ?',
                [id, clientId]
            );
            
            if (appointments.length === 0) {
                return res.status(404).json({ error: 'Запись не найдена' });
            }
            
            // Отменяем запись
            await db.execute(
                'UPDATE appointments SET status = "cancelled" WHERE id = ?',
                [id]
            );
            
            res.json({ message: 'Запись отменена' });
        } catch (error) {
            console.error('Error cancelling appointment:', error);
            res.status(500).json({ error: 'Ошибка отмены записи' });
        }
    }
};

module.exports = clientController;