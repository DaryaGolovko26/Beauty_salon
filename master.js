let currentUser = null;

document.addEventListener('DOMContentLoaded', function() {
    currentUser = requireAuth();
    if (!currentUser || currentUser.role !== 'master') {
        window.location.href = 'login.html';
        return;
    }
    
    document.getElementById('userName').textContent = currentUser.full_name;
    initializeMasterPanel();
});

function initializeMasterPanel() {
    // Переключение табов
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const tabName = this.getAttribute('data-tab');
            
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            
            this.classList.add('active');
            document.getElementById(tabName).classList.add('active');
            
            loadTabData(tabName);
        });
    });
    
    // Загружаем начальные данные
    loadTabData('appointments');
    
    // Кнопка выхода
    document.getElementById('logoutBtn').addEventListener('click', function() {
        localStorage.removeItem('token');
        window.location.href = 'login.html';
    });
}

function loadTabData(tabName) {
    switch(tabName) {
        case 'appointments':
            loadMasterAppointments();
            break;
    }
}

// Загрузка записей мастера
async function loadMasterAppointments() {
    try {
        const dateFilter = document.getElementById('appointmentDateFilter').value;
        const statusFilter = document.getElementById('appointmentStatusFilter').value;
        
        let url = `${API_BASE}/master/appointments`;
        const params = [];
        
        if (dateFilter) params.push(`date=${dateFilter}`);
        if (statusFilter) params.push(`status=${statusFilter}`);
        
        if (params.length > 0) {
            url += '?' + params.join('&');
        }
        
        const response = await fetch(url, {
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка загрузки записей');
        
        const appointments = await response.json();
        renderMasterAppointments(appointments);
    } catch (error) {
        console.error('Error loading appointments:', error);
        alert('Ошибка загрузки записей');
    }
}

function renderMasterAppointments(appointments) {
    const container = document.getElementById('appointmentsList');
    
    if (appointments.length === 0) {
        container.innerHTML = '<p>Нет записей</p>';
        return;
    }
    
    container.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>Клиент</th>
                    <th>Услуга</th>
                    <th>Дата</th>
                    <th>Время</th>
                    <th>Цена</th>
                    <th>Статус</th>
                    <th>Действия</th>
                </tr>
            </thead>
            <tbody>
                ${appointments.map(appointment => `
                    <tr>
                        <td>${appointment.client_name}</td>
                        <td>${appointment.service_name}</td>
                        <td>${appointment.appointment_date}</td>
                        <td>${appointment.appointment_time}</td>
                        <td>${appointment.service_price} руб.</td>
                        <td class="status-${appointment.status}">${getStatusText(appointment.status)}</td>
                        <td>
                            ${appointment.status === 'booked' ? `
                                <button class="btn-success" onclick="completeAppointment(${appointment.id})">Выполнено</button>
                                <button class="btn-danger" onclick="requestCancellation(${appointment.id})">Отменить</button>
                            ` : ''}
                            ${appointment.status === 'pending_cancellation' ? `
                                <span>Ожидает отмены</span>
                            ` : ''}
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

// Отметить как выполненное
async function completeAppointment(appointmentId) {
    if (!confirm('Отметить запись как выполненную?')) return;
    
    try {
        const response = await fetch(`${API_BASE}/master/appointments/${appointmentId}/complete`, {
            method: 'PUT',
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка обновления записи');
        
        loadMasterAppointments();
        alert('Запись отмечена как выполненная');
    } catch (error) {
        console.error('Error completing appointment:', error);
        alert('Ошибка обновления записи');
    }
}

// Запросить отмену
async function requestCancellation(appointmentId) {
    if (!confirm('Запросить отмену записи?')) return;
    
    try {
        const response = await fetch(`${API_BASE}/master/appointments/${appointmentId}/cancel`, {
            method: 'PUT',
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка запроса отмены');
        
        loadMasterAppointments();
        alert('Запрос на отмену отправлен');
    } catch (error) {
        console.error('Error requesting cancellation:', error);
        alert('Ошибка запроса отмены');
    }
}

function getStatusText(status) {
    const statusMap = {
        'booked': 'Забронирована',
        'completed': 'Выполнена', 
        'cancelled': 'Отменена',
        'pending_cancellation': 'Ожидает отмены'
    };
    return statusMap[status] || status;
}

function getAuthHeaders() {
    const token = localStorage.getItem('token');
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
}