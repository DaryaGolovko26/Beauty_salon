// Проверка авторизации
function checkAuth() {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user'));
    
    if (!token || !user) {
        return null;
    }
    
    return user;
}

// Редирект если не авторизован
function requireAuth() {
    const user = checkAuth();
    if (!user) {
        window.location.href = 'login.html';
        return null;
    }
    return user;
}

// Регистрация
if (document.getElementById('registerForm')) {
    document.getElementById('registerForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = {
            full_name: document.getElementById('fullName').value,
            email: document.getElementById('email').value,
            password: document.getElementById('password').value,
            phone: document.getElementById('phone').value,
        };
        
        try {
            const response = await fetch(`${API_BASE}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            });
            
            const data = await response.json();
            
            if (response.ok) {
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                redirectByRole(data.user.role);
            } else {
                alert(data.error);
            }
        } catch (error) {
            console.error('Registration error:', error);
            alert('Ошибка регистрации');
        }
    });
}

// Логин
if (document.getElementById('loginForm')) {
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = {
            email: document.getElementById('email').value,
            password: document.getElementById('password').value
        };
        
        try {
            const response = await fetch(`${API_BASE}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            });
            
            const data = await response.json();
            
            if (response.ok) {
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                redirectByRole(data.user.role);
            } else {
                alert(data.error);
            }
        } catch (error) {
            console.error('Login error:', error);
            alert('Ошибка входа');
        }
    });
}

// Редирект по роли
function redirectByRole(role) {
    switch(role) {
        case 'admin':
            window.location.href = 'admin-panel.html';
            break;
        case 'master':
            window.location.href = 'master-panel.html';
            break;
        case 'client':
            window.location.href = 'client-panel.html';
            break;
        default:
            window.location.href = 'index.html';
    }
}

// Выход
if (document.getElementById('logoutBtn')) {
    document.getElementById('logoutBtn').addEventListener('click', () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'index.html';
    });
}