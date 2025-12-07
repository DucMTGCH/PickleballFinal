const FieldAvailability = require("../models/Field_Availability");
const Bill = require("../models/Bill");
const config = require("../../configzlp.json");
const CryptoJS = require("crypto-js");
const axios = require("axios").default;
const moment = require("moment");
const qs = require("qs");

const revertAvailability = async (availabilityId) => {
  if (!availabilityId) return;
  try {
    await FieldAvailability.findByIdAndUpdate(availabilityId, {
      $set: { is_available: true, lock_time: null },
    });
  } catch (err) {
    console.error("Failed to revert availability:", err.message);
  }
};

const payment = async (req, res) => {
  const { _id } = req.body;

  if (!_id) {
    return res.status(400).json({ EC: 0, EM: "Not found data" });
  }

  try {
    const availability = await FieldAvailability.findById(_id).populate({
      path: "field_id",
      select: "name",
    });

    if (!availability) {
      return res.status(404).json({ EC: 0, EM: "Not found yard" });
    }

    if (!availability.is_available) {
      return res.status(400).json({ EC: 0, EM: "yard has been booked" });
    }

    const lockedAvailability = await FieldAvailability.findOneAndUpdate(
      { _id, is_available: true },
      { $set: { is_available: false, lock_time: new Date() } },
      { new: true }
    );

    if (!lockedAvailability) {
      return res.status(400).json({ EC: 0, EM: "yard has been booked" });
    }

    const items = [];
    const transID = Math.floor(Math.random() * 1000000);

    const fieldDoc = lockedAvailability.field_id;
    const fieldId =
      (fieldDoc && fieldDoc._id ? fieldDoc._id.toString() : fieldDoc?.toString()) ||
      lockedAvailability.field_id?.toString();

    const embed_data = {
      redirecturl: `http://localhost:5173/booking/${fieldId}`,
      field_id: _id,
    };

    const availabilityDate = moment(lockedAvailability.availability_date).format(
      "DD-MM-YYYY"
    );
    const fieldName =
      (fieldDoc && fieldDoc.name) || lockedAvailability.field_id?.name || "no xác định";

    const callbackUrl =
      process.env.ZALO_CALLBACK_URL ||
      process.env.PAYMENT_CALLBACK_URL ||
      `${process.env.SERVER_URL || "http://localhost:4000"}/api/payment/callback`;

    const order = {
      app_id: config.app_id,
      app_trans_id: `${moment().format("YYMMDD")}_${transID}`,
      app_user: req.user?.name || "anonymous",
      app_time: Date.now(),
      item: JSON.stringify(items),
      embed_data: JSON.stringify(embed_data),
      amount: lockedAvailability.price,
      callback_url: callbackUrl,
      description: `Payment  tiền cho yard: ${fieldName}, số tiền: ${lockedAvailability.price}, từ ${lockedAvailability.start_time} đến ${lockedAvailability.end_time} vào ngày ${availabilityDate}`,
      bank_code: "",
    };

    const existingBill = await Bill.findOne({
      field_availability_id: _id,
      user_id: req.user?.id || null,
      status: { $in: ["pending", "complete"] },
    });

    if (existingBill) {
      if (existingBill.status === "complete") {
        await revertAvailability(_id);
        return res
          .status(400)
          .json({ EC: 0, EM: "This booked yard has been Payment ." });
      }

      await Bill.findByIdAndUpdate(existingBill._id, {
        $set: {
          user_name: req.user?.name || "Khách",
          user_email: req.user?.email || "",
          user_id: req.user?.id || null,
          apptransid: order.app_trans_id,
          description: order.description,
          amount: lockedAvailability.price,
          apptime: order.app_time,
          order_time: Date.now(),
          field_id: fieldId,
          status: "pending",
        },
      });
    } else {
      await Bill.create({
        field_availability_id: _id,
        user_name: req.user?.name || "Customer",
        user_email: req.user?.email || "",
        user_id: req.user?.id || null,
        apptransid: order.app_trans_id,
        description: order.description,
        amount: lockedAvailability.price,
        apptime: order.app_time,
        order_time: Date.now(),
        field_id: fieldId,
        status: "pending",
      });
    }

    const data = `${config.app_id}|${order.app_trans_id}|${order.app_user}|${order.amount}|${order.app_time}|${order.embed_data}|${order.item}`;
    order.mac = CryptoJS.HmacSHA256(data, config.key1).toString();

    try {
      const result = await axios.post(config.endpoint, null, { params: order });
      return res.status(200).json({
        ...result.data,
        app_trans_id: order.app_trans_id,
        apptransid: order.app_trans_id,
        field_availability_id: _id,
      });
    } catch (error) {
      await revertAvailability(_id);
      throw new Error(error.message || "Cannot tạo liên kết Payment ");
    }
  } catch (error) {
    console.error("Payment failed:", error.message);
    await revertAvailability(_id);
    return res
      .status(500)
      .json({ message: error.message || "has been xảy ra Error whentạo Payment " });
  }
};

const callback = async (req, res) => {
  console.log("Callback received");

  let result = {};
  try {
    const dataStr = req.body.data;
    const reqMac = req.body.mac;

    const mac = CryptoJS.HmacSHA256(dataStr, config.key2).toString();
    if (reqMac !== mac) {
      result = { return_code: -1, return_message: "mac not equal" };
    } else {
      const dataJson = JSON.parse(dataStr);
      const { app_trans_id, embed_data } = dataJson;
      const { field_id } = JSON.parse(embed_data);

      const order = await Bill.findOneAndUpdate(
        { apptransid: app_trans_id },
        { $set: { status: "complete" } },
        { new: true }
      );

      if (!order) throw new Error("Order not found");

      await FieldAvailability.findByIdAndUpdate(field_id, {
        $set: { is_available: false, lock_time: new Date() },
      });

      result = { return_code: 1, return_message: "success" };
    }
  } catch (error) {
    console.error("Callback processing error:", error.message);
    result = { return_code: 0, return_message: error.message };
  }
  res.json(result);
};

const check = async (req, res) => {
  const { apptransid } = req.body;
  if (!apptransid) {
    return res.status(400).json({ EC: 0, EM: "Missing apptransid" });
  }

  const bill = await Bill.findOne({ apptransid });
  if (!bill) {
    return res.status(404).json({ EC: 0, EM: "Bill not found" });
  }

  const postData = {
    appid: config.app_id,
    apptransid,
  };

  const data = postData.appid + "|" + postData.apptransid + "|" + config.key1;
  postData.mac = CryptoJS.HmacSHA256(data, config.key1).toString();

  const postConfig = {
    method: "post",
    url: config.check,
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    data: qs.stringify(postData),
  };

  try {
    const result = await axios(postConfig);
    const { data: respData = {} } = result || {};
    const returnCode = respData.returncode;
    const transactionStatus = respData.status;

    if (returnCode !== 1) {
      return res.status(200).json({
        EC: 0,
        EM: respData.returnmessage || "Unable to verify transaction",
        status: bill.status,
      });
    }

    if (transactionStatus === 1) {
      if (bill.status !== "complete") {
        bill.status = "complete";
        await bill.save();
        if (bill.field_availability_id) {
          await FieldAvailability.findByIdAndUpdate(bill.field_availability_id, {
            $set: { is_available: false, lock_time: new Date() },
          });
        }
      }
      return res
        .status(200)
        .json({ EC: 1, EM: "Payment successful", status: "complete" });
    }

    if (transactionStatus === 0) {
      if (bill.status !== "pending") {
        bill.status = "pending";
        await bill.save();
      }
      return res
        .status(200)
        .json({ EC: 0, EM: "Payment pending", status: "pending" });
    }

    if (bill.status !== "failed") {
      bill.status = "failed";
      await bill.save();
      await revertAvailability(bill.field_availability_id);
    }

    return res
      .status(200)
      .json({ EC: 0, EM: "Payment failed", status: "failed" });
  } catch (error) {
    console.error("Payment check error:", error);
    return res.status(500).json({ EC: 0, EM: "Internal Server Error" });
  }
};

module.exports = {
  payment,
  callback,
  check,
};
