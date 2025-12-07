const FieldAvailability = require("../models/Field_Availability");
const Bill = require("../models/Bill");
const PayOS = require("@payos/node");
const moment = require("moment");
const { checkAvailableSlots } = require("../utils/checkSlots");


const payment = async (req, res) => {
  const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";
  const { _id } = req.body;
  let transID = null;

  try {
    if (!_id) {
      return res.status(400).json({ EC: 0, EM: "Not found data" });
    }

    const availability = await FieldAvailability.findById(_id)
      .populate({
        path: "field_id",
        select: "name owner_id",
        populate: { path: "owner_id", select: "business_name payment_keys" },
      })
      .lean();

    if (!availability) throw new Error("Not found yard");

    // Checkslot còn lại
    const slotInfo = await checkAvailableSlots(_id);
    if (slotInfo.error) {
      throw new Error(slotInfo.error);
    }
    if (!slotInfo.isAvailable) {
      throw new Error(
        `Yard has no more slots. Used ${slotInfo.usedSlots}/${slotInfo.maxSlots} slot.`
      );
    }

    const owner = availability.field_id.owner_id;

    console.log("information Owner:", owner); // Hiển thị information Owner ra console

    if (!owner) throw new Error("Not found information owner");

    // Checkcác trường `payment_keys`
    if (
      !owner.payment_keys ||
      !owner.payment_keys.client_id ||
      !owner.payment_keys.api_key ||
      !owner.payment_keys.checksum_key
    ) {
      throw new Error(
        "information Payment  incomplete. Please check booked settings."
      );
    }

    transID = Math.floor(Math.random() * 1000000);
    const availability_date = moment(availability.availability_date).format(
      "DD-MM-YYYY"
    );
    const description = `cash payment`; //`Payment  tiền cho yard: ${availability.field_id.name}, số tiền: ${availability.price}, từ ${availability.start_time} đến ${availability.end_time} vào ngày ${availability_date}`;

    const body = {
      orderCode: transID,
      amount: availability.price,
      description: description,
      returnUrl: `${CLIENT_URL}/successOwner.html?field_id=${availability.field_id._id}`,
      cancelUrl: `${CLIENT_URL}/cancelOwner.html?field_id=${availability.field_id._id}`,
    };

    let bill = await Bill.findOne({
      field_availability_id: _id,
      user_id: req.user.id,
      status: "pending",
    });
    console.log(bill);
    


    if (!bill) {
      bill = new Bill({
        field_availability_id: _id,
        user_name: req.user.name,
        user_email: req.user.email,
        user_id: req.user.id,
        apptransid: transID,
        description: description,
        amount: availability.price,
        order_time: new Date(),
        status: "complete",
      });
    } else {
      bill.apptransid = transID;
      bill.description = description;
      bill.amount = availability.price;
      bill.order_time = new Date();
      bill.status = "complete";
    }

    await bill.save();

    // no cần set is_available = false nữa vì dựa vào slot
    // Chỉ Update lock_time để tránh double booking trong quá trình Payment 
    await FieldAvailability.findByIdAndUpdate(
      _id,
      { lock_time: new Date() }
    );

    const payOSInstance = new PayOS(
      owner.payment_keys.client_id,
      owner.payment_keys.api_key,
      owner.payment_keys.checksum_key
    );

    const paymentLinkResponse = await payOSInstance.createPaymentLink(body);
    if (!paymentLinkResponse || !paymentLinkResponse.checkoutUrl) {
      throw new Error("Cannot tạo link Payment ");
    }

    console.log("Payment link created:", paymentLinkResponse.checkoutUrl);
    const paymentlink = paymentLinkResponse.checkoutUrl;
    return res.status(200).json({
      paymentLink: paymentlink,
      app_trans_id: transID,
      apptransid: transID,
      field_availability_id: _id,
    });
  } catch (error) {
    console.error("Payment creation failed:", error.message);

    if (_id) {
      await FieldAvailability.findByIdAndUpdate(_id, {
        $set: { lock_time: null },
      }).catch(() => {});
    }

    if (transID !== null) {
      await Bill.findOneAndUpdate(
        { apptransid: transID },
        { $set: { status: "failed" } }
      ).catch(() => {});
    }

    res.status(500).json({ message: error.message || "Cannot tạo link Payment " });
  }
};

const callback = async (req, res) => {
  // console.log(req.body);
  // console.log("Receive hook");
  // res.json({ message: "ok" });

  console.log(req.body);
  console.log("Receive hook");

  const { data } = req.body; // Take data từ webhook

  if (!data || !data.orderCode) {
    return res
      .status(400)
      .json({ message: "Transaction code not provided" });
  }

  console.log("Status: ", data.desc);

  try {
    // Tìm bill theo app_trans_id
    const order = await Bill.findOne({ apptransid: data.orderCode });
    if (!order) {
      return res.status(400).json({
        message: "Not found order with transaction code: " + data.orderCode,
      });
    }

    const normalizedStatus = String(data.status || "").toUpperCase();
    const normalizedDesc = String(data.desc || "").toLowerCase();
    const isSuccess =
      normalizedDesc === "success" || normalizedStatus === "PAID";

    if (order.status === "complete" && isSuccess) {
      return res
        .status(200)
        .json({ return_code: 1, return_message: "success", order });
    }

    order.status = isSuccess ? "complete" : "failed";
    await order.save();

    // Update information yard
    const fieldAvailability = await FieldAvailability.findById(
      order.field_availability_id
    );
    if (!fieldAvailability) {
      return res.status(400).json({
        message: "Not found yard with ID: " + order.field_availability_id,
      });
    }

    // Update lock_time hoặc giải phóng slot
    fieldAvailability.lock_time = isSuccess ? new Date() : null;
    await fieldAvailability.save();
    console.log("Transaction committed successfully.");
    res.status(200).json({ return_code: 1, return_message: "success", order });
  } catch (error) {
    console.error("Transaction failed:", error.message);
    res.status(400).json({
      return_code: 0,
      return_message: "Handle no Success. Detail: " + error.message,
    });
  }
};

module.exports = {
  payment,
  callback,
};
