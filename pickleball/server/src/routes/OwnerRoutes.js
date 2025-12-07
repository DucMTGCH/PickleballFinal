const express = require('express');
const router = express.Router();
const {
  getFieldsByOwnerId,
  generateAvailabilityRecords,
  addPriceSlot,
  updateFieldRate,
  deleteFieldRate,
  getFieldPriceSlots,
  getRevenue,
  getBookings,
  getPaymentConfig,
  updatePaymentConfig,
} = require('../controllers/OwnerController');
const middlewareController = require('../controllers/middlewareControler');

router.get('/fields', middlewareController.verifyToken, getFieldsByOwnerId);
router.post('/add', middlewareController.verifyToken, addPriceSlot);
router.post('/generate', middlewareController.verifyToken, generateAvailabilityRecords);
router.put('/update', middlewareController.verifyToken, updateFieldRate);
router.delete('/delete', middlewareController.verifyToken, deleteFieldRate);
router.get('/priceSlots', middlewareController.verifyToken, getFieldPriceSlots);
router.get('/chart/getRevenue', middlewareController.verifyToken, getRevenue);
router.get('/chart/getBookings', middlewareController.verifyToken, getBookings);
router.get('/payment-config', middlewareController.verifyToken, getPaymentConfig);
router.put('/payment-config', middlewareController.verifyToken, updatePaymentConfig);

// Service Package Routes
const {
  getServicePackages,
  getCurrentPackage,
  getRecommendedPackage,
  createPayment,
  handlePayOSCallback,
} = require('../controllers/ServicePackageController');

router.get('/service-packages', getServicePackages);
router.get('/service-package/current', middlewareController.verifyToken, getCurrentPackage);
router.get('/service-package/recommended', middlewareController.verifyToken, getRecommendedPackage);
router.post('/service-package/payment', middlewareController.verifyToken, createPayment);
router.post('/service-package/payos-callback', handlePayOSCallback);

module.exports = router;
