let currentUser = null;

document.addEventListener('DOMContentLoaded', function() {
    currentUser = requireAuth();
    if (!currentUser || currentUser.role !== 'admin') {
        window.location.href = 'login.html';
        return;
    }
    
    document.getElementById('userName').textContent = currentUser.full_name;
    initializeAdminPanel();
});

function initializeAdminPanel() {
    // Переключение табов
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const tabName = this.getAttribute('data-tab');
            
            // Обновляем активные классы
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            
            this.classList.add('active');
            document.getElementById(tabName).classList.add('active');
            
            // Загружаем данные для активного таба
            loadTabData(tabName);
        });
    });
    
    // Загружаем начальные данные
    loadTabData('services');
    
    // Инициализируем модальные окна
    initModal();
    initScheduleModal();
}

function initModal() {
    const modal = document.getElementById('serviceModal');
    const closeBtn = modal.querySelector('.close');
    
    closeBtn.addEventListener('click', () => {
        modal.style.display = 'none';
    });
    
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });
    
    // Обработчик формы услуги
    document.getElementById('serviceForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await saveService();
    });
}

function initScheduleModal() {
    const modal = document.getElementById('scheduleModal');
    const closeBtn = modal.querySelector('.close');
    
    closeBtn.addEventListener('click', () => {
        modal.style.display = 'none';
    });
    
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });
    
    // Обработчик формы графика
    document.getElementById('scheduleForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await saveSchedule();
    });
}

function loadTabData(tabName) {
    switch(tabName) {
        case 'services':
            loadServices();
            break;
        case 'users':
            loadUsers();
            break;
        case 'masters':
            loadMasters();
            break;
        case 'schedule':
            loadSchedule();
            loadScheduleFilters();
            break;
        case 'appointments':
            loadAppointments();
            break;
    }
}

// ========== УПРАВЛЕНИЕ УСЛУГАМИ ==========

async function loadServices() {
    try {
        const response = await fetch(`${API_BASE}/admin/services`, {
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
                    <th>Статус</th>
                    <th>Действия</th>
                </tr>
            </thead>
            <tbody>
                ${services.map(service => `
                    <tr>
                        <td>${service.name}</td>
                        <td>${service.description || '-'}</td>
                        <td>${service.price} руб.</td>
                        <td>${service.duration_minutes} мин.</td>
                        <td>${service.is_active ? 'Активна' : 'Неактивна'}</td>
                        <td>
                            <button class="btn-edit" onclick="editService(${service.id})">Редактировать</button>
                            <button class="btn-danger" onclick="deleteService(${service.id})">Удалить</button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

function openServiceModal(service = null) {
    const modal = document.getElementById('serviceModal');
    const title = document.getElementById('modalTitle');
    
    if (service) {
        title.textContent = 'Редактировать услугу';
        document.getElementById('serviceId').value = service.id;
        document.getElementById('serviceName').value = service.name;
        document.getElementById('serviceDescription').value = service.description || '';
        document.getElementById('servicePrice').value = service.price;
        document.getElementById('serviceDuration').value = service.duration_minutes;
        document.getElementById('serviceActive').checked = service.is_active;
    } else {
        title.textContent = 'Добавить услугу';
        document.getElementById('serviceForm').reset();
        document.getElementById('serviceId').value = '';
    }
    
    modal.style.display = 'block';
}

async function saveService() {
    const formData = {
        name: document.getElementById('serviceName').value,
        description: document.getElementById('serviceDescription').value,
        price: parseFloat(document.getElementById('servicePrice').value),
        duration_minutes: parseInt(document.getElementById('serviceDuration').value),
        is_active: document.getElementById('serviceActive').checked
    };
    
    const serviceId = document.getElementById('serviceId').value;
    const url = serviceId ? 
        `${API_BASE}/admin/services/${serviceId}` : 
        `${API_BASE}/admin/services`;
    
    const method = serviceId ? 'PUT' : 'POST';
    
    try {
        const response = await fetch(url, {
            method: method,
            headers: getAuthHeaders(),
            body: JSON.stringify(formData)
        });
        
        if (!response.ok) throw new Error('Ошибка сохранения услуги');
        
        document.getElementById('serviceModal').style.display = 'none';
        loadServices();
        alert('Услуга сохранена');
    } catch (error) {
        console.error('Error saving service:', error);
        alert('Ошибка сохранения услуги');
    }
}

async function editService(id) {
    try {
        const response = await fetch(`${API_BASE}/admin/services`, {
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка загрузки услуг');
        
        const services = await response.json();
        const service = services.find(s => s.id === id);
        
        if (service) {
            openServiceModal(service);
        }
    } catch (error) {
        console.error('Error loading service:', error);
    }
}

async function deleteService(id) {
    if (!confirm('Вы уверены, что хотите удалить эту услугу?')) return;
    
    try {
        const response = await fetch(`${API_BASE}/admin/services/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка удаления услуги');
        
        loadServices();
        alert('Услуга удалена');
    } catch (error) {
        console.error('Error deleting service:', error);
        alert('Ошибка удаления услуги');
    }
}

// ========== УПРАВЛЕНИЕ ПОЛЬЗОВАТЕЛЯМИ ==========

async function loadUsers() {
    try {
        const response = await fetch(`${API_BASE}/admin/users`, {
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка загрузки пользователей');
        
        const users = await response.json();
        renderUsers(users);
    } catch (error) {
        console.error('Error loading users:', error);
        alert('Ошибка загрузки пользователей');
    }
}

function renderUsers(users) {
    const container = document.getElementById('usersList');
    
    if (users.length === 0) {
        container.innerHTML = '<p>Нет пользователей</p>';
        return;
    }
    
    container.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Email</th>
                    <th>ФИО</th>
                    <th>Телефон</th>
                    <th>Роль</th>
                    <th>Дата регистрации</th>
                    <th>Действия</th>
                </tr>
            </thead>
            <tbody>
                ${users.map(user => `
                    <tr>
                        <td>${user.id}</td>
                        <td>${user.email}</td>
                        <td>${user.full_name}</td>
                        <td>${user.phone || '-'}</td>
                        <td>${user.role}</td>
                        <td>${new Date(user.created_at).toLocaleDateString()}</td>
                        <td>
                            <button class="btn-edit" onclick="editUser(${user.id})">Редактировать</button>
                            <button class="btn-danger" onclick="deleteUser(${user.id})">Удалить</button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

let currentUserModal = null;

function openUserModal(user = null) {
    const modal = document.getElementById('userModal');
    const title = document.getElementById('userModalTitle');
    
    if (user) {
        title.textContent = 'Редактировать пользователя';
        document.getElementById('userId').value = user.id;
        document.getElementById('userEmail').value = user.email;
        document.getElementById('userFullName').value = user.full_name;
        document.getElementById('userPhone').value = user.phone || '';
        document.getElementById('userRole').value = user.role;
        document.getElementById('userPassword').required = false;
    } else {
        title.textContent = 'Добавить пользователя';
        document.getElementById('userForm').reset();
        document.getElementById('userId').value = '';
        document.getElementById('userPassword').required = true;
    }
    
    modal.style.display = 'block';
    currentUserModal = modal;
}

function closeUserModal() {
    if (currentUserModal) {
        currentUserModal.style.display = 'none';
    }
}

document.getElementById('userForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveUser();
});

async function saveUser() {
    const formData = {
        email: document.getElementById('userEmail').value,
        full_name: document.getElementById('userFullName').value,
        phone: document.getElementById('userPhone').value,
        role: document.getElementById('userRole').value
    };
    
    const userId = document.getElementById('userId').value;
    const password = document.getElementById('userPassword').value;
    
    if (!userId && password) {
        formData.password = password;
    }
    
    const url = userId ? 
        `${API_BASE}/admin/users/${userId}` : 
        `${API_BASE}/admin/users`;
    
    const method = userId ? 'PUT' : 'POST';
    
    try {
        const response = await fetch(url, {
            method: method,
            headers: getAuthHeaders(),
            body: JSON.stringify(formData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Ошибка сохранения пользователя');
        }
        
        closeUserModal();
        loadUsers();
        alert('Пользователь сохранен');
    } catch (error) {
        console.error('Error saving user:', error);
        alert(error.message || 'Ошибка сохранения пользователя');
    }
}

async function editUser(id) {
    try {
        const response = await fetch(`${API_BASE}/admin/users`, {
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка загрузки пользователей');
        
        const users = await response.json();
        const user = users.find(u => u.id === id);
        
        if (user) {
            openUserModal(user);
        }
    } catch (error) {
        console.error('Error loading user:', error);
        alert('Ошибка загрузки данных пользователя');
    }
}

async function deleteUser(id) {
    if (!confirm('Вы уверены, что хотите удалить этого пользователя?')) return;
    
    try {
        const response = await fetch(`${API_BASE}/admin/users/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка удаления пользователя');
        
        loadUsers();
        alert('Пользователь удален');
    } catch (error) {
        console.error('Error deleting user:', error);
        alert('Ошибка удаления пользователя');
    }
}

// ========== УПРАВЛЕНИЕ МАСТЕРАМИ ==========

let currentMasterModal = null;

function openMasterModal(master = null) {
    const modal = document.getElementById('masterModal');
    const title = document.getElementById('masterModalTitle');
    
    if (master) {
        title.textContent = 'Редактировать мастера';
        document.getElementById('masterId').value = master.id;
        document.getElementById('masterEmail').value = master.email;
        document.getElementById('masterFullName').value = master.full_name;
        document.getElementById('masterPhone').value = master.phone || '';
        document.getElementById('masterSpecialization').value = master.specialization || '';
        document.getElementById('masterExperience').value = master.work_experience || 0;
        document.getElementById('masterActive').checked = master.is_active;
        document.getElementById('masterPassword').required = false;
    } else {
        title.textContent = 'Добавить мастера';
        document.getElementById('masterForm').reset();
        document.getElementById('masterId').value = '';
        document.getElementById('masterPassword').required = true;
    }
    
    modal.style.display = 'block';
    currentMasterModal = modal;
}

function closeMasterModal() {
    if (currentMasterModal) {
        currentMasterModal.style.display = 'none';
    }
}

document.getElementById('masterForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveMaster();
});

async function saveMaster() {
    const formData = {
        email: document.getElementById('masterEmail').value,
        full_name: document.getElementById('masterFullName').value,
        phone: document.getElementById('masterPhone').value,
        specialization: document.getElementById('masterSpecialization').value,
        work_experience: parseInt(document.getElementById('masterExperience').value),
        is_active: document.getElementById('masterActive').checked
    };
    
    const masterId = document.getElementById('masterId').value;
    const password = document.getElementById('masterPassword').value;
    
    if (!masterId && password) {
        formData.password = password;
    }
    
    const url = masterId ? 
        `${API_BASE}/admin/masters/${masterId}` : 
        `${API_BASE}/admin/masters`;
    
    const method = masterId ? 'PUT' : 'POST';
    
    try {
        const response = await fetch(url, {
            method: method,
            headers: getAuthHeaders(),
            body: JSON.stringify(formData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Ошибка сохранения мастера');
        }
        
        closeMasterModal();
        loadMasters();
        alert('Мастер сохранен');
    } catch (error) {
        console.error('Error saving master:', error);
        alert(error.message || 'Ошибка сохранения мастера');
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
                    <th>ID</th>
                    <th>ФИО</th>
                    <th>Email</th>
                    <th>Телефон</th>
                    <th>Специализация</th>
                    <th>Опыт работы</th>
                    <th>Статус</th>
                    <th>Действия</th>
                </tr>
            </thead>
            <tbody>
                ${masters.map(master => `
                    <tr>
                        <td>${master.id}</td>
                        <td>${master.full_name}</td>
                        <td>${master.email}</td>
                        <td>${master.phone || '-'}</td>
                        <td>${master.specialization || '-'}</td>
                        <td>${master.work_experience || 0} лет</td>
                        <td>${master.is_active ? 'Активен' : 'Неактивен'}</td>
                        <td>
                            <button class="btn-edit" onclick="editMaster(${master.id})">Редактировать</button>
                            <button class="btn-danger" onclick="deleteMaster(${master.id})">Удалить</button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

async function editMaster(id) {
    try {
        const response = await fetch(`${API_BASE}/admin/masters`, {
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка загрузки мастеров');
        
        const masters = await response.json();
        const master = masters.find(m => m.id === id);
        
        if (master) {
            openMasterModal(master);
        }
    } catch (error) {
        console.error('Error loading master:', error);
        alert('Ошибка загрузки данных мастера');
    }
}

async function deleteMaster(id) {
    if (!confirm('Вы уверены, что хотите удалить этого мастера?')) return;
    
    try {
        const response = await fetch(`${API_BASE}/admin/masters/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка удаления мастера');
        
        loadMasters();
        alert('Мастер удален');
    } catch (error) {
        console.error('Error deleting master:', error);
        alert('Ошибка удаления мастера');
    }
}

async function loadMasters() {
    try {
        const response = await fetch(`${API_BASE}/admin/masters`, {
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

// ========== УПРАВЛЕНИЕ ЗАПИСЯМИ ==========

async function loadAppointments() {
    try {
        const response = await fetch(`${API_BASE}/admin/appointments`, {
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка загрузки записей');
        
        const appointments = await response.json();
        renderAppointments(appointments);
    } catch (error) {
        console.error('Error loading appointments:', error);
        alert('Ошибка загрузки записей');
    }
}

function renderAppointments(appointments) {
    const container = document.getElementById('appointmentsList');
    
    if (appointments.length === 0) {
        container.innerHTML = '<p>Нет записей</p>';
        return;
    }
    
    container.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Клиент</th>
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
                        <td>${appointment.id}</td>
                        <td>${appointment.client_name}</td>
                        <td>${appointment.master_name}</td>
                        <td>${appointment.service_name}</td>
                        <td>${appointment.appointment_date}</td>
                        <td>${appointment.appointment_time}</td>
                        <td>${appointment.service_price} руб.</td>
                        <td class="status-${appointment.status}">${getStatusText(appointment.status)}</td>
                        <td>
                            <button class="btn-edit" onclick="editAppointment(${appointment.id})">Редактировать</button>
                            <button class="btn-danger" onclick="deleteAppointment(${appointment.id})">Удалить</button>
                        </td>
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

let currentAppointmentModal = null;

async function openAppointmentModal(appointment = null) {
    const modal = document.getElementById('appointmentModal');
    const title = document.getElementById('appointmentModalTitle');
    
    await loadFormData();
    
    if (appointment) {
        title.textContent = 'Редактировать запись';
        document.getElementById('appointmentId').value = appointment.id;
        document.getElementById('appointmentClient').value = appointment.client_id;
        document.getElementById('appointmentMaster').value = appointment.master_id;
        document.getElementById('appointmentService').value = appointment.service_id;
        document.getElementById('appointmentDate').value = appointment.appointment_date;
        document.getElementById('appointmentTime').value = appointment.appointment_time;
        document.getElementById('appointmentStatus').value = appointment.status;
    } else {
        title.textContent = 'Добавить запись';
        document.getElementById('appointmentForm').reset();
        document.getElementById('appointmentId').value = '';
    }
    
    modal.style.display = 'block';
    currentAppointmentModal = modal;
}

function closeAppointmentModal() {
    if (currentAppointmentModal) {
        currentAppointmentModal.style.display = 'none';
    }
}

async function loadFormData() {
    try {
        const clientsResponse = await fetch(`${API_BASE}/admin/users`, {
            headers: getAuthHeaders()
        });
        const clients = await clientsResponse.json();
        const clientSelect = document.getElementById('appointmentClient');
        clientSelect.innerHTML = '<option value="">Выберите клиента</option>' +
            clients.filter(user => user.role === 'client')
                  .map(user => `<option value="${user.id}">${user.full_name} (${user.email})</option>`)
                  .join('');

        const mastersResponse = await fetch(`${API_BASE}/admin/masters`, {
            headers: getAuthHeaders()
        });
        const masters = await mastersResponse.json();
        const masterSelect = document.getElementById('appointmentMaster');
        masterSelect.innerHTML = '<option value="">Выберите мастера</option>' +
            masters.map(master => `<option value="${master.id}">${master.full_name} (${master.specialization})</option>`)
                  .join('');

        const servicesResponse = await fetch(`${API_BASE}/admin/services`, {
            headers: getAuthHeaders()
        });
        const services = await servicesResponse.json();
        const serviceSelect = document.getElementById('appointmentService');
        serviceSelect.innerHTML = '<option value="">Выберите услугу</option>' +
            services.filter(service => service.is_active)
                   .map(service => `<option value="${service.id}">${service.name} - ${service.price} руб.</option>`)
                   .join('');

    } catch (error) {
        console.error('Error loading form data:', error);
        alert('Ошибка загрузки данных для формы');
    }
}

document.getElementById('appointmentForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveAppointment();
});

async function saveAppointment() {
    const formData = {
        client_id: parseInt(document.getElementById('appointmentClient').value),
        master_id: parseInt(document.getElementById('appointmentMaster').value),
        service_id: parseInt(document.getElementById('appointmentService').value),
        appointment_date: document.getElementById('appointmentDate').value,
        appointment_time: document.getElementById('appointmentTime').value,
        status: document.getElementById('appointmentStatus').value
    };
    
    const appointmentId = document.getElementById('appointmentId').value;
    
    const url = appointmentId ? 
        `${API_BASE}/admin/appointments/${appointmentId}` : 
        `${API_BASE}/admin/appointments`;
    
    const method = appointmentId ? 'PUT' : 'POST';
    
    try {
        const response = await fetch(url, {
            method: method,
            headers: getAuthHeaders(),
            body: JSON.stringify(formData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Ошибка сохранения записи');
        }
        
        closeAppointmentModal();
        loadAppointments();
        alert('Запись сохранена');
    } catch (error) {
        console.error('Error saving appointment:', error);
        alert(error.message || 'Ошибка сохранения записи');
    }
}

async function editAppointment(id) {
    try {
        const response = await fetch(`${API_BASE}/admin/appointments`, {
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка загрузки записей');
        
        const appointments = await response.json();
        const appointment = appointments.find(a => a.id === id);
        
        if (appointment) {
            openAppointmentModal(appointment);
        }
    } catch (error) {
        console.error('Error loading appointment:', error);
        alert('Ошибка загрузки данных записи');
    }
}

async function deleteAppointment(id) {
    if (!confirm('Вы уверены, что хотите удалить эту запись?')) return;
    
    try {
        const response = await fetch(`${API_BASE}/admin/appointments/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка удаления записи');
        
        loadAppointments();
        alert('Запись удалена');
    } catch (error) {
        console.error('Error deleting appointment:', error);
        alert('Ошибка удаления записи');
    }
}

// ========== УПРАВЛЕНИЕ ГРАФИКОМ РАБОТЫ ==========

let currentScheduleModal = null;

async function openScheduleModal(schedule = null) {
    const modal = document.getElementById('scheduleModal');
    const title = document.getElementById('scheduleModalTitle');
    
    // Загружаем мастеров в выпадающий список
    await loadMastersForSchedule();
    
    if (schedule) {
        title.textContent = 'Редактировать график';
        document.getElementById('scheduleId').value = schedule.id;
        document.getElementById('scheduleMaster').value = schedule.master_id;
        document.getElementById('scheduleDate').value = schedule.date;
        document.getElementById('scheduleStartTime').value = schedule.start_time;
        document.getElementById('scheduleEndTime').value = schedule.end_time;
    } else {
        title.textContent = 'Добавить график';
        document.getElementById('scheduleForm').reset();
        document.getElementById('scheduleId').value = '';
        
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('scheduleDate').value = today;
    }
    
    modal.style.display = 'block';
    currentScheduleModal = modal;
}

function closeScheduleModal() {
    if (currentScheduleModal) {
        currentScheduleModal.style.display = 'none';
    }
}

async function loadMastersForSchedule() {
    try {
        const response = await fetch(`${API_BASE}/admin/masters`, {
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка загрузки мастеров');
        
        const masters = await response.json();
        const masterSelect = document.getElementById('scheduleMaster');
        
        masterSelect.innerHTML = '<option value="">Выберите мастера</option>';
        
        masters.forEach(master => {
            if (master.is_active) {
                const option = document.createElement('option');
                option.value = master.id;
                option.textContent = master.full_name;
                masterSelect.appendChild(option);
            }
        });
        
    } catch (error) {
        console.error('Error loading masters for schedule:', error);
        alert('Ошибка загрузки списка мастеров');
    }
}

async function loadScheduleFilters() {
    try {
        const response = await fetch(`${API_BASE}/admin/masters`, {
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка загрузки мастеров');
        
        const masters = await response.json();
        const masterFilter = document.getElementById('scheduleMasterFilter');
        
        masterFilter.innerHTML = '<option value="">Все мастера</option>';
        
        masters.forEach(master => {
            if (master.is_active) {
                const option = document.createElement('option');
                option.value = master.id;
                option.textContent = master.full_name;
                masterFilter.appendChild(option);
            }
        });
        
    } catch (error) {
        console.error('Error loading schedule filters:', error);
    }
}

async function loadSchedule() {
    try {
        const masterId = document.getElementById('scheduleMasterFilter').value;
        const dateFrom = document.getElementById('scheduleDateFrom').value;
        const dateTo = document.getElementById('scheduleDateTo').value;
        
        let url = `${API_BASE}/admin/schedule`;
        const params = [];
        
        if (masterId) params.push(`master_id=${masterId}`);
        if (dateFrom) params.push(`date_from=${dateFrom}`);
        if (dateTo) params.push(`date_to=${dateTo}`);
        
        if (params.length > 0) {
            url += '?' + params.join('&');
        }
        
        const response = await fetch(url, {
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка загрузки графика');
        
        const schedule = await response.json();
        renderSchedule(schedule);
        
    } catch (error) {
        console.error('Error loading schedule:', error);
        alert('Ошибка загрузки графика работы');
    }
}

function renderSchedule(schedule) {
    const container = document.getElementById('scheduleList');
    
    if (schedule.length === 0) {
        container.innerHTML = '<p>Нет данных о графике работы</p>';
        return;
    }
    
    container.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>Мастер</th>
                    <th>Дата</th>
                    <th>Начало работы</th>
                    <th>Окончание работы</th>
                    <th>Длительность</th>
                    <th>Действия</th>
                </tr>
            </thead>
            <tbody>
                ${schedule.map(entry => {
                    const start = new Date(`1970-01-01T${entry.start_time}`);
                    const end = new Date(`1970-01-01T${entry.end_time}`);
                    const duration = (end - start) / (1000 * 60 * 60);
                    
                    return `
                    <tr>
                        <td>${entry.master_name}</td>
                        <td>${entry.date}</td>
                        <td>${entry.start_time}</td>
                        <td>${entry.end_time}</td>
                        <td>${duration} часов</td>
                        <td>
                            <button class="btn-edit" onclick="editSchedule(${entry.id})">Редактировать</button>
                            <button class="btn-danger" onclick="deleteSchedule(${entry.id})">Удалить</button>
                        </td>
                    </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;
}

async function saveSchedule() {
    const formData = {
        master_id: parseInt(document.getElementById('scheduleMaster').value),
        date: document.getElementById('scheduleDate').value,
        start_time: document.getElementById('scheduleStartTime').value,
        end_time: document.getElementById('scheduleEndTime').value
    };
    
    const scheduleId = document.getElementById('scheduleId').value;
    const url = scheduleId ? 
        `${API_BASE}/admin/schedule/${scheduleId}` : 
        `${API_BASE}/admin/schedule`;
    
    const method = scheduleId ? 'PUT' : 'POST';
    
    try {
        const response = await fetch(url, {
            method: method,
            headers: getAuthHeaders(),
            body: JSON.stringify(formData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Ошибка сохранения графика');
        }
        
        closeScheduleModal();
        loadSchedule();
        alert('График сохранен');
    } catch (error) {
        console.error('Error saving schedule:', error);
        alert(error.message || 'Ошибка сохранения графика');
    }
}

async function editSchedule(id) {
    try {
        const response = await fetch(`${API_BASE}/admin/schedule`, {
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка загрузки графика');
        
        const schedule = await response.json();
        const scheduleEntry = schedule.find(s => s.id === id);
        
        if (scheduleEntry) {
            openScheduleModal(scheduleEntry);
        }
    } catch (error) {
        console.error('Error loading schedule:', error);
        alert('Ошибка загрузки данных графика');
    }
}

async function deleteSchedule(id) {
    if (!confirm('Вы уверены, что хотите удалить эту запись графика?')) return;
    
    try {
        const response = await fetch(`${API_BASE}/admin/schedule/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        
        if (!response.ok) throw new Error('Ошибка удаления графика');
        
        loadSchedule();
        alert('Запись графика удалена');
    } catch (error) {
        console.error('Error deleting schedule:', error);
        alert('Ошибка удаления графика');
    }
}

// ========== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ==========

function getAuthHeaders() {
    const token = localStorage.getItem('token');
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
}