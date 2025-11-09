let currentUser = null;

document.addEventListener('DOMContentLoaded', function() {
    currentUser = requireAuth();
    if (!currentUser || currentUser.role !== 'client') {
        window.location.href = 'login.html';
        return;
    }
    
    document.getElementById('userName').textContent = currentUser.full_name;
    initializeClientPanel();
});

function initializeClientPanel() {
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
    
    // Обработчик формы записи
    document.getElementById('bookingForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await bookAppointment();
    });
    
    // Загружаем начальные данные
    loadTabData('book');
    
    // Кнопка выхода
    document.getElementById('logoutBtn').addEventListener('click', function() {
        localStorage.removeItem('token');
        window.location.href = 'login.html';
    });
}

function loadTabData(tabName) {
    switch(tabName) {
        case 'book':
            loadBookingData();
            break;
        case 'appointments':
            loadClientAppointments();
            break;
        case 'masters':
            loadMasters();
            break;
        case 'services':
            loadServices();
            break;
    }
}

// Загрузка данных для формы записи
async function loadBookingData() {
    try {
        // Загружаем услуги
        const servicesResponse = await fetch(`${API_BASE}/client/services`, {
            headers: getAuthHeaders()
        });
        const services = await servicesResponse.json();
        const serviceSelect = document.getElementById('bookingService');
        serviceSelect.innerHTML = '<option value="">Выберите услугу</option>' +
            services.map(service => `<option value="${service.id}">${service.name} - ${service.price} руб.</option>`)
                   .join('');

        // Загружаем мастеров
        const mastersResponse = await fetch(`${API_BASE}/client/masters`, {
            headers: getAuthHeaders()
        });
        const masters = await mastersResponse.json();
        const masterSelect = document.getElementById('bookingMaster');
        masterSelect.innerHTML = '<option value="">Выберите мастера</option>' +
            masters.map(master => `<option value="${master.id}">${master.full_name} - ${master.specialization}</option>`)
                   .join('');

    } catch (error) {
        console.error('Error loading booking data:', error);
        alert('Ошибка загрузки данных для записи');
    }
}

// Запись на услугу
async function bookAppointment() {
    const formData = {
        service_id: parseInt(document.getElementById('bookingService').value),
        master_id: parseInt(document.getElementById('bookingMaster').value),
        appointment_date: document.getElementById('bookingDate').value,
        appointment_time: document.getElementById('bookingTime').value
    };
    
    try {
        const response = await fetch(`${API_BASE}/client/appointments`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(formData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Ошибка создания записи');
        }
        
        document.getElementById('bookingForm').reset();
        alert('Запись успешно создана!');
        loadTabData('appointments'); // Переходим к списку записей
        
    } catch (error) {
        console.error('Error booking appointment:', error);
        alert(error.message || 'Ошибка создания записи');
    }
}

// Загрузка записей клиента
async function loadClientAppointments() {
    try {
        const response = await fetch(`${API_BASE}/client/appointments`, {
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка загрузки записей');
        
        const appointments = await response.json();
        renderClientAppointments(appointments);
    } catch (error) {
        console.error('Error loading appointments:', error);
        alert('Ошибка загрузки записей');
    }
}

function renderClientAppointments(appointments) {
    const container = document.getElementById('clientAppointmentsList');
    
    if (appointments.length === 0) {
        container.innerHTML = '<p>У вас нет записей</p>';
        return;
    }
    
    container.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>Мастер</th>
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
                        <td>${appointment.master_name}</td>
                        <td>${appointment.service_name}</td>
                        <td>${appointment.appointment_date}</td>
                        <td>${appointment.appointment_time}</td>
                        <td>${appointment.service_price} руб.</td>
                        <td class="status-${appointment.status}">${getStatusText(appointment.status)}</td>
                        <td>
                            ${appointment.status === 'booked' ? `
                                <button class="btn-danger" onclick="cancelAppointment(${appointment.id})">Отменить</button>
                            ` : ''}
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

// Отмена записи клиентом
async function cancelAppointment(appointmentId) {
    if (!confirm('Вы уверены, что хотите отменить запись?')) return;
    
    try {
        const response = await fetch(`${API_BASE}/client/appointments/${appointmentId}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка отмены записи');
        
        loadClientAppointments();
        alert('Запись отменена');
    } catch (error) {
        console.error('Error cancelling appointment:', error);
        alert('Ошибка отмены записи');
    }
}

// Загрузка списка мастеров
async function loadMasters() {
    try {
        const response = await fetch(`${API_BASE}/client/masters`, {
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка загрузки мастеров');
        
        const masters = await response.json();
        renderMasters(masters);
    } catch (error) {
        console.error('Error loading masters:', error);
        alert('Ошибка загрузки мастеров');
    }
}

function renderMasters(masters) {
    const container = document.getElementById('mastersList');
    
    if (masters.length === 0) {
        container.innerHTML = '<p>Нет мастеров</p>';
        return;
    }
    
    container.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>ФИО</th>
                    <th>Специализация</th>
                    <th>Опыт работы</th>
                </tr>
            </thead>
            <tbody>
                ${masters.map(master => `
                    <tr>
                        <td>${master.full_name}</td>
                        <td>${master.specialization || '-'}</td>
                        <td>${master.work_experience || 0} лет</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

// Загрузка списка услуг
async function loadServices() {
    try {
        const response = await fetch(`${API_BASE}/client/services`, {
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка загрузки услуг');
        
        const services = await response.json();
        renderServices(services);
    } catch (error) {
        console.error('Error loading services:', error);
        alert('Ошибка загрузки услуг');
    }
}

function renderServices(services) {
    const container = document.getElementById('servicesList');
    
    if (services.length === 0) {
        container.innerHTML = '<p>Нет услуг</p>';
        return;
    }
    
    container.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>Название</th>
                    <th>Описание</th>
                    <th>Цена</th>
                    <th>Длительность</th>
                </tr>
            </thead>
            <tbody>
                ${services.map(service => `
                    <tr>
                        <td>${service.name}</td>
                        <td>${service.description || '-'}</td>
                        <td>${service.price} руб.</td>
                        <td>${service.duration_minutes} мин.</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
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