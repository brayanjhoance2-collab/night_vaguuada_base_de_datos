CREATE DATABASE IF NOT EXISTS nightvagua_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE nightvagua_db;

CREATE TABLE IF NOT EXISTS subscripciones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  user_id INT DEFAULT NULL,
  purchase_token TEXT NOT NULL,
  product_id VARCHAR(255) NOT NULL,
  order_id VARCHAR(255),
  package_name VARCHAR(255) NOT NULL,
  estado ENUM('active', 'pending', 'expired', 'cancelled', 'on_hold', 'paused') DEFAULT 'pending',
  fecha_inicio DATETIME NOT NULL,
  fecha_expiracion DATETIME NOT NULL,
  auto_renovacion BOOLEAN DEFAULT FALSE,
  pais VARCHAR(10),
  precio DECIMAL(10, 2),
  moneda VARCHAR(10),
  cancelado BOOLEAN DEFAULT FALSE,
  razon_cancelacion VARCHAR(255),
  datos_raw TEXT,
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_user_id (user_id),
  INDEX idx_purchase_token (purchase_token(255)),
  INDEX idx_estado (estado),
  INDEX idx_fecha_expiracion (fecha_expiracion),
  INDEX idx_email_estado (email, estado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS historial_webhooks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  subscripcion_id INT,
  tipo_notificacion INT,
  datos_webhook TEXT,
  fecha_recepcion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (subscripcion_id) REFERENCES subscripciones(id) ON DELETE SET NULL,
  INDEX idx_subscripcion (subscripcion_id),
  INDEX idx_fecha (fecha_recepcion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;