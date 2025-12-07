const cron = require("node-cron");
const Order = require("../models/Bill");
const moment = require("moment");
const FieldAvailability = require("../models/Field_Availability");

cron.schedule("* * * * *", async () => {
  try {
    const fifteenMinutesAgo = moment().subtract(1.5, "minutes").valueOf();

    // Tìm các order có status 'pending' và thời gian tạo trước 15 phút
    const orders = await Order.find({
      status: "pending",
      order_time: { $lt: fifteenMinutesAgo },
    });
    // Update status của các order này thành 'canceled'
    for (const order of orders) {
      order.status = "canceled";
      await order.save();
      console.log(
        `Order ${order.apptransid} has been Update thành 'canceled'`
      );

      // Mở khóa yard tương ứng
      const fieldAvailability = await FieldAvailability.findById(
        order.field_availability_id
      );
      if (fieldAvailability) {
        fieldAvailability.is_available = true; // booked lại status yard
        fieldAvailability.lock_time = null; // booked lock_time về null
        await fieldAvailability.save(); // Lưu thay đổi
        console.log(`yard ${fieldAvailability._id} has been mở khóa.`);
      } else {
        console.log(`Not found yard cho order ${order.apptransid}.`);
      }
    }
  } catch (error) {
    console.error("Error whenUpdate status order:", error);
  }
});
//unlock field
