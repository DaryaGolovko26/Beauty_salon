const db = require('../utils/database');

// Вспомогательная функция для получения master_id
async function getMasterId(userId) {
    const [masters] = await db.execute(
        'SELECT id FROM masters WHERE user_id = ?',
        [userId]
    );
    return masters.length > 0 ? masters[0].id : null;
}

const masterController = {
    // Получить записи мастера
    getMasterAppointments: async (req, res) => {
        try {
            const masterId = await getMasterId(req.user.id);
            if (!masterId) {
                return res.status(404).json({ error: 'Мастер не найден' });
            }
            
            const { date, status } = req.query;
            
            let query = `
                SELECT a.*, 
                       c.full_name as client_name,
                       s.name as service_name,
                       s.price as service_price
                FROM appointments a
                JOIN users c ON a.client_id = c.id
                JOIN services s ON a.service_id = s.id
                WHERE a.master_id = ?
            `;
            const params = [masterId];
            
            if (date) {
                query += ' AND a.appointment_date = ?';
                params.push(date);
            }
            
            if (status) {
                query += ' AND a.status = ?';
                params.push(status);
            }
            
            query += ' ORDER BY a.appointment_date, a.appointment_time';
            
            const [appointments] = await db.execute(query, params);
            res.json(appointments);
        } catch (error) {
            console.error('Error getting master appointments:', error);
            res.status(500).json({ error: 'Ошибка получения записей' });
        }
    },

    // Отметить запись как выполненную
    completeAppointment: async (req, res) => {
        try {
            const { id } = req.params;
            const masterId = await getMasterId(req.user.id);
            if (!masterId) {
                return res.status(404).json({ error: 'Мастер не найден' });
            }
            
            // Проверяем, что запись принадлежит мастеру
            const [appointments] = await db.execute(
                'SELECT * FROM appointments WHERE id = ? AND master_id = ?',
                [id, masterId]
            );
            
            if (appointments.length === 0) {
                return res.status(404).json({ error: 'Запись не найдена' });
            }
            
            // Обновляем статус
            await db.execute(
                'UPDATE appointments SET status = "completed" WHERE id = ?',
                [id]
            );
            
            res.json({ message: 'Запись отмечена как выполненная' });
        } catch (error) {
            console.error('Error completing appointment:', error);
            res.status(500).json({ error: 'Ошибка обновления записи' });
        }
    },

    // Запросить отмену записи
    requestCancellation: async (req, res) => {
        try {
            const { id } = req.params;
            const masterId = await getMasterId(req.user.id);
            if (!masterId) {
                return res.status(404).json({ error: 'Мастер не найден' });
            }
            
            // Проверяем, что запись принадлежит мастеру
            const [appointments] = await db.execute(
                'SELECT * FROM appointments WHERE id = ? AND master_id = ?',
                [id, masterId]
            );
            
            if (appointments.length === 0) {
                return res.status(404).json({ error: 'Запись не найдена' });
            }
            
            // Обновляем статус
            await db.execute(
                'UPDATE appointments SET status = "pending_cancellation" WHERE id = ?',
                [id]
            );
            
            res.json({ message: 'Запрос на отмену отправлен' });
        } catch (error) {
            console.error('Error requesting cancellation:', error);
            res.status(500).json({ error: 'Ошибка запроса отмены' });
        }
    },

    // Получить профиль мастера
    getMasterProfile: async (req, res) => {
        try {
            const masterId = await getMasterId(req.user.id);
            if (!masterId) {
                return res.status(404).json({ error: 'Мастер не найден' });
            }
            
            const [masters] = await db.execute(`
                SELECT m.*, u.email, u.full_name, u.phone 
                FROM masters m 
                JOIN users u ON m.user_id = u.id 
                WHERE m.id = ?
            `, [masterId]);
            
            if (masters.length === 0) {
                return res.status(404).json({ error: 'Мастер не найден' });
            }
            
            res.json(masters[0]);
        } catch (error) {
            console.error('Error getting master profile:', error);
            res.status(500).json({ error: 'Ошибка получения профиля' });
        }
    },

    // Обновить профиль мастера
    updateMasterProfile: async (req, res) => {
        try {
            const masterId = await getMasterId(req.user.id);
            if (!masterId) {
                return res.status(404).json({ error: 'Мастер не найден' });
            }
            
            const { full_name, phone, specialization, work_experience } = req.body;

            // Получаем данные мастера
            const [masters] = await db.execute(`
                SELECT m.*, u.email, u.full_name, u.phone 
                FROM masters m 
                JOIN users u ON m.user_id = u.id 
                WHERE m.id = ?
            `, [masterId]);
            
            if (masters.length === 0) {
                return res.status(404).json({ error: 'Мастер не найден' });
            }

            const master = masters[0];
            const userId = master.user_id;

            // Обновляем данные пользователя
            await db.execute(
                'UPDATE users SET full_name = ?, phone = ? WHERE id = ?',
                [full_name, phone, userId]
            );

            // Обновляем данные мастера
            await db.execute(
                'UPDATE masters SET specialization = ?, work_experience = ? WHERE id = ?',
                [specialization, work_experience, masterId]
            );

            res.json({ message: 'Профиль обновлен' });
        } catch (error) {
            console.error('Error updating master profile:', error);
            res.status(500).json({ error: 'Ошибка обновления профиля' });
        }
    }
};

module.exports = masterController;