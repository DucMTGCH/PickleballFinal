const Bill = require("../models/Bill");
const payos = require("../utils/payos");

const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";
const PAYMENT_RETURN_URL =
  process.env.PAYOS_OWNER_RETURN_URL || `${CLIENT_URL}/successOwner.html`;
const PAYMENT_CANCEL_URL =
  process.env.PAYOS_OWNER_CANCEL_URL || `${CLIENT_URL}/cancelOwner.html`;

const payment = async (req, res) => {
  try {
    const orderCode = Number(String(Date.now()).slice(-6)); // Tạo orderCode duy nhất
    const description = "Payment  registed yard";
    const amount = 10000; // Số tiền cố định cho việc tạo yard (có thể cấu hình)

    const paymentBody = {
      orderCode,
      amount,
      description,
      returnUrl: PAYMENT_RETURN_URL,
      cancelUrl: PAYMENT_CANCEL_URL,
    };

    const bill = new Bill({
      user_id: req.user.id,
      user_name: req.user.name,
      user_email: req.user.email,
      apptransid: orderCode.toString(),
      description,
      amount,
      order_time: Date.now(),
      status: "pending",
    });
    await bill.save();

    const paymentLinkResponse = await payos.createPaymentLink(paymentBody);

    if (!paymentLinkResponse || !paymentLinkResponse.checkoutUrl) {
      throw new Error("Cannot tạo link Payment ");
    }

    const paymentlink = paymentLinkResponse.checkoutUrl;
    console.log("Payment link created:", paymentlink);

    return res.status(200).json({
      paymentlink,
      apptransid: orderCode.toString(),
    });
  } catch (error) {
    console.error("Payment creation failed:", error.message);
    return res.status(500).json({ message: error.message });
  }
};

const callback = async (req, res) => {
  console.log("PayOS owner callback received:", req.body);

  const { data } = req.body;
  if (!data || !data.orderCode) {
    return res
      .status(400)
      .json({ message: "transaction code no is provided" });
  }

  try {
    const order = await Bill.findOne({
      apptransid: data.orderCode.toString(),
    });

    if (!order) {
      return res.status(400).json({
        message: "Not found order with transaction code: " + data.orderCode,
      });
    }

    if (order.status === "complete") {
      return res
        .status(200)
        .json({ return_code: 0, return_message: "success" });
    }

    const normalizedStatus = String(data.status || "").toUpperCase();
    const normalizedDesc = String(data.desc || "").toLowerCase();
    order.status =
      normalizedDesc === "success" || normalizedStatus === "PAID"
        ? "complete"
        : "failed";
    await order.save();

    console.log("Order status updated to:", order.status);

    return res.status(200).json({
      return_code: 0,
      return_message: "success",
      EC: order.status === "complete" ? 1 : 0,
      EM: order.status === "complete" ? "Success" : "fail",
      order,
    });
  } catch (error) {
    console.error("Callback processing failed:", error.message);
    return res.status(400).json({
      return_code: 1,
      return_message: "Handle no Success. Detail: " + error.message,
      EC: 0,
      EM: "fail",
    });
  }
};

const check = async (req, res) => {
  const { apptransid } = req.body;
  if (!apptransid) {
    return res.status(400).json({ message: "Order ID no is provided" });
  }

  try {
    const response = await payos.getPaymentLinkInformation(apptransid);
    console.log("PayOS transaction status response:", response);

    const bill = await Bill.findOne({
      apptransid: apptransid.toString(),
    });

    if (!bill) {
      return res
        .status(404)
        .json({ EC: 0, EM: "Not found transaction information" });
    }

    const normalizedStatus = String(response.status || "").toUpperCase();

    if (normalizedStatus === "PAID") {
      if (bill.status !== "complete") {
        bill.status = "complete";
        await bill.save();
      }
      return res.status(200).json({ EC: 1, EM: "Payment successful" });
    }

    if (normalizedStatus === "PENDING") {
      if (bill.status !== "pending") {
        bill.status = "pending";
        await bill.save();
      }
      return res.status(200).json({ EC: 0, EM: "Payment pending" });
    }

    if (bill.status !== "failed") {
      bill.status = "failed";
      await bill.save();
    }

    return res.status(200).json({ EC: 0, EM: "Payment not completed" });
  } catch (error) {
    console.error("Error checking transaction status:", error);
    return res.status(500).json({ message: "Transaction status check failed" });
  }
};

module.exports = {
  payment,
  callback,
  check,
};
