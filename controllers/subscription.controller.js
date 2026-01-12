const googlePlayService = require('../services/googlePlay.service');
const subscriptionModel = require('../models/subscription.model');

const verificarSuscripcion = async (req, res) => {
  try {
    const { 
      purchaseToken, 
      productId, 
      email,
      packageName,
      orderId,
      userId
    } = req.body;

    if (!purchaseToken || !productId || !email) {
      return res.status(400).json({
        success: false,
        message: 'Faltan datos requeridos: purchaseToken, productId, email'
      });
    }

    const subscripcionExistente = await subscriptionModel.buscarPorToken(purchaseToken);

    if (subscripcionExistente) {
      return res.json({
        success: true,
        message: 'Suscripción ya registrada',
        data: {
          subscripcionId: subscripcionExistente.id,
          estado: subscripcionExistente.estado,
          expira: subscripcionExistente.fecha_expiracion
        }
      });
    }

    const ahora = new Date();
    const expiracion = new Date();
    
    if (productId.includes('monthly')) {
      expiracion.setMonth(expiracion.getMonth() + 1);
    } else if (productId.includes('year')) {
      expiracion.setFullYear(expiracion.getFullYear() + 1);
    }

    const nuevaSuscripcion = await subscriptionModel.crear({
      email: email,
      user_id: userId || null,
      purchase_token: purchaseToken,
      product_id: productId,
      order_id: orderId || null,
      package_name: packageName || process.env.GOOGLE_PLAY_PACKAGE_NAME,
      estado: 'active',
      fecha_inicio: ahora,
      fecha_expiracion: expiracion,
      auto_renovacion: true,
      pais: null,
      precio: productId.includes('monthly') ? '2.95' : '29.99',
      moneda: 'USD',
      cancelado: false,
      datos_raw: JSON.stringify(req.body)
    });

    res.status(201).json({
      success: true,
      message: 'Suscripción registrada exitosamente',
      data: {
        subscripcionId: nuevaSuscripcion.insertId,
        estado: 'active',
        expira: expiracion
      }
    });

  } catch (error) {
    console.error('Error verificando suscripción:', error);
    res.status(500).json({
      success: false,
      message: 'Error al verificar suscripción',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

const webhookGooglePlay = async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || !message.data) {
      return res.status(400).json({
        success: false,
        message: 'Datos de webhook inválidos'
      });
    }

    const decodedData = Buffer.from(message.data, 'base64').toString('utf-8');
    const notificationData = JSON.parse(decodedData);

    const { subscriptionNotification } = notificationData;

    if (!subscriptionNotification) {
      return res.status(400).json({
        success: false,
        message: 'No es una notificación de suscripción'
      });
    }

    const { 
      purchaseToken, 
      subscriptionId, 
      notificationType 
    } = subscriptionNotification;

    const suscripcion = await subscriptionModel.buscarPorToken(purchaseToken);

    if (!suscripcion) {
      console.warn('Suscripción no encontrada para token:', purchaseToken);
      return res.status(404).json({
        success: false,
        message: 'Suscripción no encontrada'
      });
    }

    let nuevoEstado = suscripcion.estado;
    let cancelado = suscripcion.cancelado;

    switch(notificationType) {
      case 1:
        nuevoEstado = 'active';
        break;
      case 2:
        nuevoEstado = 'active';
        break;
      case 3:
        cancelado = true;
        break;
      case 4:
        nuevoEstado = 'active';
        break;
      case 5:
        nuevoEstado = 'on_hold';
        break;
      case 6:
        nuevoEstado = 'active';
        break;
      case 7:
        nuevoEstado = 'active';
        break;
      case 8:
        nuevoEstado = 'paused';
        break;
      case 9:
        nuevoEstado = 'paused';
        break;
      case 10:
        nuevoEstado = 'paused';
        break;
      case 12:
        nuevoEstado = 'expired';
        break;
      case 13:
        nuevoEstado = 'expired';
        break;
      default:
        console.log('Tipo de notificación desconocido:', notificationType);
    }

    await subscriptionModel.actualizar(suscripcion.id, {
      estado: nuevoEstado,
      cancelado: cancelado
    });

    res.status(200).json({
      success: true,
      message: 'Webhook procesado correctamente'
    });

  } catch (error) {
    console.error('Error procesando webhook:', error);
    res.status(500).json({
      success: false,
      message: 'Error procesando webhook'
    });
  }
};

const obtenerEstadoSuscripcion = async (req, res) => {
  try {
    const { email } = req.params;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email requerido'
      });
    }

    const suscripcion = await subscriptionModel.buscarActiva(email);

    if (!suscripcion) {
      return res.json({
        success: true,
        activa: false,
        message: 'No hay suscripción activa'
      });
    }

    const ahora = new Date();
    const expiracion = new Date(suscripcion.fecha_expiracion);
    const activa = expiracion > ahora && suscripcion.estado === 'active';

    res.json({
      success: true,
      activa: activa,
      data: {
        productId: suscripcion.product_id,
        estado: suscripcion.estado,
        fechaInicio: suscripcion.fecha_inicio,
        fechaExpiracion: suscripcion.fecha_expiracion,
        autoRenovacion: suscripcion.auto_renovacion,
        cancelado: suscripcion.cancelado
      }
    });

  } catch (error) {
    console.error('Error obteniendo estado:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener estado de suscripción'
    });
  }
};

const obtenerHistorialSuscripciones = async (req, res) => {
  try {
    const { email } = req.params;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email requerido'
      });
    }

    const historial = await subscriptionModel.obtenerHistorial(email);

    res.json({
      success: true,
      total: historial.length,
      data: historial
    });

  } catch (error) {
    console.error('Error obteniendo historial:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener historial'
    });
  }
};

module.exports = {
  verificarSuscripcion,
  webhookGooglePlay,
  obtenerEstadoSuscripcion,
  obtenerHistorialSuscripciones
};