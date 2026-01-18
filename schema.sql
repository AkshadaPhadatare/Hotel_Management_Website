CREATE DATABASE IF NOT EXISTS hotel_db;

USE hotel_db;

CREATE TABLE IF NOT EXISTS rooms (
    id INT AUTO_INCREMENT PRIMARY KEY,
    room_number VARCHAR(10) UNIQUE NOT NULL,
    room_type ENUM(
        'Single',
        'Double',
        'Suite',
        'Deluxe'
    ) NOT NULL,
    price_per_night DECIMAL(10, 2) NOT NULL,
    status ENUM(
        'Available',
        'Occupied',
        'Maintenance'
    ) DEFAULT 'Available',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS guests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    id_proof VARCHAR(50),
    loyalty_points INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    guest_id INT NOT NULL,
    room_id INT NOT NULL,
    check_in_date DATE NOT NULL,
    check_out_date DATE NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    status ENUM(
        'Pending',
        'Confirmed',
        'CheckedIn',
        'CheckedOut',
        'Cancelled'
    ) DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (guest_id) REFERENCES guests (id),
    FOREIGN KEY (room_id) REFERENCES rooms (id)
);

CREATE TABLE IF NOT EXISTS payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    payment_method ENUM(
        'Cash',
        'Card',
        'UPI',
        'NetBanking'
    ) NOT NULL,
    payment_status ENUM(
        'Pending',
        'Completed',
        'Failed'
    ) DEFAULT 'Pending',
    transaction_id VARCHAR(100),
    payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id) REFERENCES bookings (id)
);

CREATE TABLE IF NOT EXISTS feedback (
    id INT AUTO_INCREMENT PRIMARY KEY,
    guest_id INT NOT NULL,
    rating INT CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (guest_id) REFERENCES guests (id)
);

CREATE TABLE IF NOT EXISTS services (
    id INT AUTO_INCREMENT PRIMARY KEY,
    service_name VARCHAR(100) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    image_url VARCHAR(255),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS booking_services (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    service_id INT NOT NULL,
    quantity INT DEFAULT 1,
    booking_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id) REFERENCES bookings (id),
    FOREIGN KEY (service_id) REFERENCES services (id)
);

-- Seed some initial data
INSERT INTO
    rooms (
        room_number,
        room_type,
        price_per_night,
        status
    ) (
        '101',
        'Single',
        8000.00,
        'Available'
    ),
    (
        '102',
        'Double',
        12000.00,
        'Available'
    ),
    (
        '201',
        'Suite',
        25000.00,
        'Available'
    ),
    (
        '202',
        'Deluxe',
        15000.00,
        'Available'
    )
ON DUPLICATE KEY UPDATE
    status = VALUES(status);

INSERT INTO
    services (service_name, price)
VALUES ('Room Service', 2000.00),
    ('Laundry', 800.00),
    ('Spa', 5000.00),
    ('Airport Pickup', 3500.00)
ON DUPLICATE KEY UPDATE
    price = VALUES(price);

CREATE TABLE IF NOT EXISTS staff (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    role ENUM(
        'Manager',
        'Receptionist',
        'Housekeeping',
        'Chef',
        'Security',
        'Other'
    ) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20) NOT NULL,
    salary DECIMAL(10, 2) NOT NULL,
    shift ENUM('Morning', 'Evening', 'Night') NOT NULL,
    status ENUM(
        'Active',
        'On Leave',
        'Resigned'
    ) DEFAULT 'Active',
    joined_at DATE DEFAULT(CURRENT_DATE),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);