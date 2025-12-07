const cron = require("node-cron");
const Bill = require("../models/Bill");
const FieldAvailability = require("../models/Field_Availability");
const Field = require("../models/Field");
const moment = require("moment");
const { sendBookingReminder } = require("./emailService");


const getBookingStartTime = (availabilityDate, startTime) => {
  const [hours, minutes] = startTime.split(":").map(Number);
  
  // Tạo Date object từ availabilityDate (có thể là Date or string)
  const date = new Date(availabilityDate);
  
  // booked giờ phút giây về 0 để chỉ Take ngày
  const bookingStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  
  // Add giờ và phút từ startTime
  bookingStart.setHours(hours, minutes, 0, 0);
  
  return bookingStart;
};

const checkAndSendReminders = async (minutesBefore) => {
  try {
    const now = new Date();
    const targetTime = moment(now).add(minutesBefore, "minutes").toDate();
    
    console.log(`[Reminder ${minutesBefore}m] Đang Checkreminders lúc ${now.toISOString()}, target: ${targetTime.toISOString()}`);
    
    const bills = await Bill.find({
      status: "complete",
      field_availability_id: { $ne: null },
    })
      .populate({
        path: "field_availability_id",
        populate: {
          path: "field_id",
          select: "name location",
        },
      })
      .lean();

    console.log(`[Reminder ${minutesBefore}m] Found ${bills.length} bills có status complete`);

    let sentCount = 0;
    let errorCount = 0;
    let skippedCount = 0;

    for (const bill of bills) {
      if (!bill.field_availability_id) {
        console.log(`[Reminder ${minutesBefore}m] Bill ${bill._id} no có field_availability_id`);
        skippedCount++;
        continue;
      }

      const availability = bill.field_availability_id;
      
      // Checknếu availability là ObjectId Not yet được populate (chỉ là string or object rỗng)
      if (!availability || typeof availability !== 'object' || !availability.availability_date) {
        console.log(`[Reminder ${minutesBefore}m] Bill ${bill._id} - field_availability_id Not yet được populate or lack data`);
        skippedCount++;
        continue;
      }

      const field = availability.field_id;

      if (!field) {
        console.log(`[Reminder ${minutesBefore}m] Bill ${bill._id} - Not found field`);
        skippedCount++;
        continue;
      }

      // Tính thời gian bắt đầu của booking
      const bookingStartTime = getBookingStartTime(
        availability.availability_date,
        availability.start_time
      );

      const timeDiff = Math.abs(
        bookingStartTime.getTime() - targetTime.getTime()
      );
      const twoMinutes = 2 * 60 * 1000; // 2 phút

      console.log(`[Reminder ${minutesBefore}m] Bill ${bill._id}: bookingStart=${bookingStartTime.toISOString()}, timeDiff=${Math.round(timeDiff/1000/60)} phút`);

      if (timeDiff <= twoMinutes) {
        const reminderKey = minutesBefore.toString();
        // reminder_sent có thể là Map or Object
        let hasSentReminder = false;
        if (bill.reminder_sent) {
          if (bill.reminder_sent instanceof Map) {
            hasSentReminder = bill.reminder_sent.get(reminderKey) === true;
          } else if (typeof bill.reminder_sent === 'object') {
            hasSentReminder = bill.reminder_sent[reminderKey] === true;
          }
        }

        if (!hasSentReminder) {
          console.log(`[Reminder ${minutesBefore}m] Send email cho Bill ${bill._id} - User: ${bill.user_email}`);
          
          // Send email nhắc
          const bookingInfo = {
            userEmail: bill.user_email,
            userName: bill.user_name,
            fieldName: field.name,
            location: field.location,
            bookingDate: availability.availability_date,
            startTime: availability.start_time,
            endTime: availability.end_time,
            amount: bill.amount,
            minutesUntil: minutesBefore,
          };

          const result = await sendBookingReminder(bookingInfo);

          if (result.success) {
            // Đánh dấu has been Send nhắc
            const updateField = {};
            updateField[`reminder_sent.${reminderKey}`] = true;
            await Bill.findByIdAndUpdate(bill._id, {
              $set: updateField,
            });

            sentCount++;
            console.log(`[Reminder ${minutesBefore}m] ✓ has been Send email Success cho Bill ${bill._id}`);
          } else {
            errorCount++;
            console.error(
              `[Reminder ${minutesBefore}m] ✗ Error Send email cho booking ${bill._id}:`,
              result.error
            );
          }
        } else {
          console.log(`[Reminder ${minutesBefore}m] Bill ${bill._id} has been Send reminder ${minutesBefore}m before`);
          skippedCount++;
        }
      } else {
        skippedCount++;
      }
    }

    if (sentCount > 0 || errorCount > 0 || skippedCount > 0) {
      console.log(`[Reminder ${minutesBefore}m] Tổng kết: ${sentCount} has been Send, ${errorCount} Error, ${skippedCount} bỏ qua`);
    }
  } catch (error) {
    console.error(
      `[Reminder ${minutesBefore}m] Error whenCheckvà Send nhắc lịch:`,
      error
    );
  }
};


const startReminderCron = () => {
  console.log("🚀 has been khởi động cron job nhắc lịch (chạy mỗi phút)");
  cron.schedule("* * * * *", async () => {
    const reminderOffsets = [30, 20, 10];
    for (const minutesBefore of reminderOffsets) {
      await checkAndSendReminders(minutesBefore);
    }
  });
};

module.exports = { startReminderCron, checkAndSendReminders };

