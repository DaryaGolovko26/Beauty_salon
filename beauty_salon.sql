CREATE DATABASE beauty_salon;
USE beauty_salon;

-- Пользователи (все роли в одной таблице)
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('client', 'master', 'admin') NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Услуги
CREATE TABLE services (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    duration_minutes INT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE
);

-- Мастера (расширенная информация)
CREATE TABLE masters (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    specialization TEXT,
    work_experience INT,
    is_active BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- График работы мастеров
CREATE TABLE master_schedule (
    id INT AUTO_INCREMENT PRIMARY KEY,
    master_id INT NOT NULL,
    date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    FOREIGN KEY (master_id) REFERENCES masters(id) ON DELETE CASCADE
);

-- Записи клиентов
CREATE TABLE appointments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    client_id INT NOT NULL,
    master_id INT NOT NULL,
    service_id INT NOT NULL,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    status ENUM('booked', 'completed', 'cancelled', 'pending_cancellation') DEFAULT 'booked',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (master_id) REFERENCES masters(id) ON DELETE CASCADE,
    FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
);

-- Создаем администратора по умолчанию
INSERT INTO users (email, password_hash, full_name, role) 
VALUES ('admin@beauty-salon.com', '$2a$10$8K1p/a0dRTlB0ZQO2qR0E.9bTz7bW5Qc8n5Y8Z7v6X3kL9M2N4V5C', 'Главный Администратор', 'admin');

-- Добавляем тестовые услуги
INSERT INTO services (name, description, price, duration_minutes) VALUES
('Стрижка', 'Мужская стрижка', 30.00, 60),
('Маникюр', 'Классический маникюр', 45.00, 40),
('Окрашивание волос', 'Сложное окрашивание', 400.00, 300);