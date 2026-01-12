const express = require('express');
const router = express.Router();
const subscriptionController = require('../controllers/subscription.controller');

router.post('/verify', subscriptionController.verificarSuscripcion);

router.post('/webhook', subscriptionController.webhookGooglePlay);

router.get('/status/:email', subscriptionController.obtenerEstadoSuscripcion);

router.get('/history/:email', subscriptionController.obtenerHistorialSuscripciones);

module.exports = router;