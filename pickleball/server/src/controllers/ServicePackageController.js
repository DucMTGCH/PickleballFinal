const ServicePackage = require("../models/ServicePackage");
const ServiceSubscription = require("../models/ServiceSubscription");
const Owner = require("../models/Owner");
const Field = require("../models/Field");
const { authenticateUser } = require("../utils/checkOwner");
const payOS = require("../utils/payos");
const mongoose = require("mongoose");
const moment = require("moment");

/**
 * Take information các service package
 */
const getServicePackages = async (req, res) => {
  try {
    const packages = await ServicePackage.find();
    
    // Nếu Not yet có Package trong DB, tạo mặc định
    if (packages.length === 0) {
      const basicPackage = new ServicePackage({
        name: 'basic',
        price: 500000, // 500k
        max_fields: 3,
        description: 'Package simple for owner yards with less than 3 yards',
        features: [
          'Maximum 3 yards',
          'Manage booked yard schedule',
          'basic revenue statistics',
          'Email support',
        ],
      });

      const premiumPackage = new ServicePackage({
        name: 'premium',
        price: 1499000, // 1499k
        max_fields: 999, // Unlimited
        description: 'Package premium for home field with more than 3 yards',
        features: [
          'no yardage limit',
          'Advanced booked yard calendar management',
          'statistical revenue Detail',
          '24/7 Support',
          'Multimedia Payment Integration',
        ],
      });

      await basicPackage.save();
      await premiumPackage.save();

      const allPackages = await ServicePackage.find();
      return res.status(200).json({
        EC: 1,
        EM: 'Take list service package Success',
        DT: allPackages,
      });
    }

    res.status(200).json({
      EC: 1,
      EM: 'Take list service package Success',
      DT: packages,
    });
  } catch (error) {
    res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};

/**
 * Take information service package hiện tại của owner yard
 */
const getCurrentPackage = async (req, res) => {
  try {
    const auth = authenticateUser(req, res, ["owner"]);
    if (!auth) return;
    const owner_id = auth.id;

    const owner = await Owner.findById(owner_id)
      .populate('service_package.subscription_id');

    if (!owner) {
      return res.status(404).json({
        EC: 0,
        EM: 'Not found owner yard',
      });
    }

    // Đếm số yard hiện tại
    const fieldCount = await Field.countDocuments({ owner_id });

    // CheckPackage có expired no
    let isExpired = false;
    if (owner.service_package?.expires_at) {
      isExpired = new Date(owner.service_package.expires_at) < new Date();
    }

    res.status(200).json({
      EC: 1,
      EM: 'Take information service package Success',
      DT: {
        current_package: owner.service_package?.package_name || null,
        expires_at: owner.service_package?.expires_at || null,
        is_expired: isExpired,
        field_count: fieldCount,
        subscription: owner.service_package?.subscription_id || null,
      },
    });
  } catch (error) {
    res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};

/**
 * propose service package phù hợp dựa trên số yard
 */
const getRecommendedPackage = async (req, res) => {
  try {
    const auth = authenticateUser(req, res, ["owner"]);
    if (!auth) return;
    const owner_id = auth.id;

    const fieldCount = await Field.countDocuments({ owner_id });
    const recommendedPackage = fieldCount < 3 ? 'basic' : 'premium';

    const packageInfo = await ServicePackage.findOne({ name: recommendedPackage });

    res.status(200).json({
      EC: 1,
      EM: 'Take Package propose Success',
      DT: {
        recommended: recommendedPackage,
        field_count: fieldCount,
        package_info: packageInfo,
      },
    });
  } catch (error) {
    res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};

/**
 * Tạo Payment  PayOS cho service package
 */
const createPayment = async (req, res) => {
  const session = await mongoose.startSession();
  let transactionCommitted = false;
  try {
    const auth = authenticateUser(req, res, ["owner"]);
    if (!auth) return;
    const owner_id = auth.id;

    const { package_name, months = 1 } = req.body; // months: số Month registed

    if (!package_name || !['basic', 'premium'].includes(package_name)) {
      return res.status(400).json({
        EC: 0,
        EM: 'service package no valid',
      });
    }

    // Take information Package
    const packageInfo = await ServicePackage.findOne({ name: package_name });
    if (!packageInfo) {
      return res.status(404).json({
        EC: 0,
        EM: 'Not found service package',
      });
    }

    // Tính tổng tiền
    const totalAmount = packageInfo.price * months;

    // Checksố yard
    const fieldCount = await Field.countDocuments({ owner_id });
    if (package_name === 'basic' && fieldCount >= 3) {
      return res.status(400).json({
        EC: 0,
        EM: 'If you have 3 yards or more, please choose Package premium',
      });
    }

    // Tạo mã order cho PayOS
    const orderCode = Math.floor(Math.random() * 1000000);
    const description = `Pkg-${package_name}-${months}m`.slice(0, 25);
    const returnUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/owner/service-package/success`;
    const cancelUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/owner/service-package/success?status=cancelled`;

    const paymentBody = {
      orderCode,
      amount: totalAmount,
      description,
      returnUrl,
      cancelUrl,
    };

    const paymentLinkResponse = await payOS.createPaymentLink(paymentBody);
    if (!paymentLinkResponse || !paymentLinkResponse.checkoutUrl) {
      throw new Error("Cannot tạo link Payment ");
    }

    const owner = await Owner.findById(owner_id);

    let subscriptionId = null;
    let expiresAt = null;

    if (
      owner?.service_package?.subscription_id &&
      owner.service_package?.package_name === package_name &&
      owner.service_package?.expires_at &&
      new Date(owner.service_package.expires_at) >= new Date()
    ) {
      // Gia hạn Package hiện tại
      const existingSubscription = await ServiceSubscription.findById(
        owner.service_package.subscription_id
      );

      if (existingSubscription) {
        const newEndDate = moment(existingSubscription.end_date)
          .add(months, 'months')
          .toDate();

        existingSubscription.end_date = newEndDate;
        existingSubscription.price = totalAmount;
        existingSubscription.status = 'pending';
        existingSubscription.payment_transaction_id = orderCode.toString();
        await existingSubscription.save();

        subscriptionId = existingSubscription._id;
        expiresAt = newEndDate;
      }
    }

    if (!subscriptionId) {
      // Tạo subscription mới
      const endDate = moment().add(months, 'months').toDate();
      const subscription = await ServiceSubscription.create({
        owner_id,
        package_name,
        price: totalAmount,
        start_date: new Date(),
        end_date: endDate,
        status: 'pending',
        payment_transaction_id: orderCode.toString(),
      });

      subscriptionId = subscription._id;
      expiresAt = endDate;
    }

    // Update information service package cho Owner
    await Owner.findByIdAndUpdate(owner_id, {
      $set: {
        'service_package.package_name': package_name,
        'service_package.subscription_id': subscriptionId,
        'service_package.expires_at': expiresAt,
      },
    });

    res.status(200).json({
      EC: 1,
      EM: 'Tạo link Payment successful',
      DT: {
        payment_url: paymentLinkResponse.checkoutUrl,
        order_id: orderCode.toString(),
        subscription_id: subscriptionId,
        amount: totalAmount,
      },
    });
  } catch (error) {
    console.error('Error creating payment:', error);
    res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};

/**
 * Handle callback từ PayOS
 */
const handlePayOSCallback = async (req, res) => {
  try {
    const { data } = req.body; // Take data từ webhook PayOS

    if (!data || !data.orderCode) {
      return res.status(400).json({
        EC: 0,
        EM: 'transaction code no is provided',
      });
    }

    // Tìm subscription theo orderCode (orderCode được lưu trong payment_transaction_id)
    const subscription = await ServiceSubscription.findOne({
      payment_transaction_id: data.orderCode.toString(),
    });

    if (!subscription) {
      return res.status(404).json({
        EC: 0,
        EM: 'Not found order',
      });
    }

    // Checkstatus trước whenUpdate
    if (subscription.status === 'active') {
      return res.status(200).json({
        EC: 1,
        EM: 'order has been Handle before',
      });
    }

    if (data.desc === 'success' || data.status === 'PAID') {
      // Payment successful
      subscription.status = 'active';
      await subscription.save();

      // Update Owner
      await Owner.findByIdAndUpdate(subscription.owner_id, {
        $set: {
          'service_package.package_name': subscription.package_name,
          'service_package.subscription_id': subscription._id,
          'service_package.expires_at': subscription.end_date,
        },
      });

      return res.status(200).json({
        EC: 1,
        EM: 'Payment successful',
        DT: subscription,
      });
    } else {
      // Payment failed or cancel
      subscription.status = 'cancelled';
      await subscription.save();

      return res.status(200).json({
        EC: 0,
        EM: 'Payment failed or been cancel',
        DT: subscription,
      });
    }
  } catch (error) {
    console.error('Error handling PayOS callback:', error);
    res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};

module.exports = {
  getServicePackages,
  getCurrentPackage,
  getRecommendedPackage,
  createPayment,
  handlePayOSCallback,
};

