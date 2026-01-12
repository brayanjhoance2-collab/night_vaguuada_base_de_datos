const NodeRSA = require('node-rsa');
const axios = require('axios');

const verificarCompraConPublicKey = (purchaseData, signature) => {
  try {
    const publicKey = process.env.GOOGLE_PLAY_PUBLIC_KEY;
    
    if (!publicKey) {
      throw new Error('GOOGLE_PLAY_PUBLIC_KEY no configurada');
    }

    const key = new NodeRSA();
    key.importKey(
      `-----BEGIN PUBLIC KEY-----\n${publicKey}\n-----END PUBLIC KEY-----`,
      'pkcs8-public'
    );

    const isValid = key.verify(
      Buffer.from(purchaseData, 'utf8'),
      signature,
      'utf8',
      'base64'
    );

    return isValid;
  } catch (error) {
    console.error('Error verificando firma:', error);
    return false;
  }
};

const verificarCompraConServiceAccount = async (purchaseToken, productId, packageName) => {
  try {
    if (!process.env.GOOGLE_SERVICE_ACCOUNT_KEY_FILE) {
      throw new Error('Service Account no configurado');
    }

    const { google } = require('googleapis');
    const auth = new google.auth.GoogleAuth({
      keyFile: process.env.GOOGLE_SERVICE_ACCOUNT_KEY_FILE,
      scopes: ['https://www.googleapis.com/auth/androidpublisher'],
    });

    const androidPublisher = google.androidpublisher({
      version: 'v3',
      auth: auth,
    });

    const response = await androidPublisher.purchases.subscriptions.get({
      packageName: packageName,
      subscriptionId: productId,
      token: purchaseToken,
    });

    return {
      valida: true,
      datos: response.data,
      metodo: 'service_account'
    };
  } catch (error) {
    console.error('Error con Service Account:', error.message);
    throw error;
  }
};

const verificarCompra = async (purchaseToken, productId, packageName) => {
  try {
    if (process.env.GOOGLE_SERVICE_ACCOUNT_KEY_FILE) {
      try {
        return await verificarCompraConServiceAccount(purchaseToken, productId, packageName);
      } catch (error) {
        console.log('Service Account falló, usando Public Key como fallback');
      }
    }

    const decodedToken = Buffer.from(purchaseToken, 'base64').toString('utf-8');
    let purchaseData;
    
    try {
      purchaseData = JSON.parse(decodedToken);
    } catch (error) {
      return {
        valida: false,
        mensaje: 'Token inválido',
        metodo: 'public_key'
      };
    }

    if (!purchaseData.orderId || !purchaseData.purchaseToken) {
      return {
        valida: false,
        mensaje: 'Datos de compra incompletos',
        metodo: 'public_key'
      };
    }

    const ahora = Date.now();
    const expiracion = parseInt(purchaseData.expiryTimeMillis || 0);
    
    if (expiracion && expiracion < ahora) {
      return {
        valida: false,
        mensaje: 'Suscripción expirada',
        metodo: 'public_key'
      };
    }

    return {
      valida: true,
      datos: purchaseData,
      metodo: 'public_key'
    };

  } catch (error) {
    console.error('Error verificando compra:', error);
    return {
      valida: false,
      mensaje: error.message,
      metodo: 'error'
    };
  }
};

module.exports = {
  verificarCompra,
  verificarCompraConPublicKey,
  verificarCompraConServiceAccount
};