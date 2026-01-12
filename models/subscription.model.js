const { pool } = require('../config/database');

const crear = async (datos) => {
  const connection = await pool.getConnection();
  try {
    const query = `
      INSERT INTO subscripciones (
        email,
        user_id,
        purchase_token,
        product_id,
        order_id,
        package_name,
        estado,
        fecha_inicio,
        fecha_expiracion,
        auto_renovacion,
        pais,
        precio,
        moneda,
        cancelado,
        datos_raw
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await connection.execute(query, [
      datos.email,
      datos.user_id,
      datos.purchase_token,
      datos.product_id,
      datos.order_id,
      datos.package_name,
      datos.estado,
      datos.fecha_inicio,
      datos.fecha_expiracion,
      datos.auto_renovacion ? 1 : 0,
      datos.pais,
      datos.precio,
      datos.moneda,
      datos.cancelado ? 1 : 0,
      datos.datos_raw
    ]);

    return result;
  } finally {
    connection.release();
  }
};

const buscarPorToken = async (purchaseToken) => {
  const connection = await pool.getConnection();
  try {
    const query = `
      SELECT * FROM subscripciones 
      WHERE purchase_token = ?
      ORDER BY fecha_creacion DESC
      LIMIT 1
    `;

    const [rows] = await connection.execute(query, [purchaseToken]);
    return rows.length > 0 ? rows[0] : null;
  } finally {
    connection.release();
  }
};

const buscarActiva = async (email) => {
  const connection = await pool.getConnection();
  try {
    const query = `
      SELECT * FROM subscripciones 
      WHERE email = ? 
      AND estado = 'active'
      AND fecha_expiracion > NOW()
      AND cancelado = 0
      ORDER BY fecha_expiracion DESC
      LIMIT 1
    `;

    const [rows] = await connection.execute(query, [email]);
    return rows.length > 0 ? rows[0] : null;
  } finally {
    connection.release();
  }
};

const actualizar = async (id, datos) => {
  const connection = await pool.getConnection();
  try {
    const campos = [];
    const valores = [];

    if (datos.estado !== undefined) {
      campos.push('estado = ?');
      valores.push(datos.estado);
    }
    if (datos.fecha_expiracion !== undefined) {
      campos.push('fecha_expiracion = ?');
      valores.push(datos.fecha_expiracion);
    }
    if (datos.auto_renovacion !== undefined) {
      campos.push('auto_renovacion = ?');
      valores.push(datos.auto_renovacion ? 1 : 0);
    }
    if (datos.cancelado !== undefined) {
      campos.push('cancelado = ?');
      valores.push(datos.cancelado ? 1 : 0);
    }
    if (datos.datos_raw !== undefined) {
      campos.push('datos_raw = ?');
      valores.push(datos.datos_raw);
    }

    campos.push('fecha_actualizacion = NOW()');

    valores.push(id);

    const query = `
      UPDATE subscripciones 
      SET ${campos.join(', ')}
      WHERE id = ?
    `;

    const [result] = await connection.execute(query, valores);
    return result;
  } finally {
    connection.release();
  }
};

const obtenerHistorial = async (email) => {
  const connection = await pool.getConnection();
  try {
    const query = `
      SELECT 
        id,
        product_id,
        order_id,
        estado,
        fecha_inicio,
        fecha_expiracion,
        auto_renovacion,
        pais,
        precio,
        moneda,
        cancelado,
        fecha_creacion
      FROM subscripciones 
      WHERE email = ?
      ORDER BY fecha_creacion DESC
    `;

    const [rows] = await connection.execute(query, [email]);
    return rows;
  } finally {
    connection.release();
  }
};

const limpiarExpiradas = async () => {
  const connection = await pool.getConnection();
  try {
    const query = `
      UPDATE subscripciones 
      SET estado = 'expired'
      WHERE fecha_expiracion < NOW()
      AND estado != 'expired'
    `;

    const [result] = await connection.execute(query);
    return result;
  } finally {
    connection.release();
  }
};

module.exports = {
  crear,
  buscarPorToken,
  buscarActiva,
  actualizar,
  obtenerHistorial,
  limpiarExpiradas
};