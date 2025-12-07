const mongoose = require("mongoose");
const dotenv = require("dotenv");
const Bill = require("./src/models/Bill");
const FieldAvailability = require("./src/models/Field_Availability");
const Field = require("./src/models/Field");
const { checkAndSendReminders } = require("./src/utils/bookingReminder");
const moment = require("moment");

// Load environment variables
dotenv.config();

// Connect to MongoDB
const connectDB = async () => { 
try { 
await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/pickable"); 
console.log("✓ Connected to MongoDB"); 
} catch (error) { 
console.error("✗ MongoDB connection error:", error); 
process.exit(1); 
}
};

const simulateBooking = async () => { 
try { 
await connectDB(); 


const testEmail = "thanhdev38@gmail.com"; 
const testUserName = " Test"; 
const minutesUntilBooking = 11; 

console.log("\n=== booked yard ==="); 
console.log(`Email test: ${testEmail}`); 
console.log(`Time booked yard: ${minutesUntilBooking} minute\n`); 

console.log("1. Searching or creating Field..."); 
let field = await Field.findOne(); 

if (!field) { 
console.log(" Not found Field creating new Field ..."); 
const Owner = require("./src/models/Owner"); 
const owner = await Owner.findOne(); 

if (!owner) { 
console.error(" ✗ Not found Owner . Please create Owner first."); 
process.exit(1); 
} 

field = new Field({ 
owner_id: owner._id, 
name: "yard Test", 
location: "123 Test, Test, Ho Chi Minh City", 
type: "football", 
description: "yard test Checkemail", 
availability_status: true, 
max_slots: 8, 
price: [{ 
startHour: "06:00", 
endHour: "22:00", 
price: 200000, 
is_weekend: false 
}] 
}); 
await field.save(); 
console.log(` ✓ has been Field : ${field.name} (ID: ${field._id})`); 
} else { 
console.log(` ✓ Found Field: ${field.name} (ID: ${field._id})`); 
} 


console.log("\n2. Creating FieldAvailability..."); 
const now = new Date(); 
const bookingDate = new Date(now.getTime() + minutesUntilBooking * 60 * 1000); 


const startHour = bookingDate.getHours(); 
const startMinute = bookingDate.getMinutes(); 
const startTime = `${String(startHour).padStart(2, '0')}:${String(startMinute).padStart(2, '0')}`; 

const endDate = new Date(bookingDate.getTime() + 60 * 60 * 1000); 
const endHour = endDate.getHours(); 
const endMinute = endDate.getMinutes(); 
const endTime = `${String(endHour).padStart(2, '0')}:${String(endMinute).padStart(2, '0')}`; 

const priceObj = field.price && field.price.length > 0 ? field.price[0] : { price: 200000 }; 

const availability = new FieldAvailability({ 
field_id: field._id, 
price_id: field.price && field.price.length > 0 ? field.price[0]._id : null, 
availability_date: bookingDate, 
start_time: startTime, 
end_time: endTime, 
is_available: true, 
price: priceObj.price 
}); 

await availability.save(); 
console.log(`  has created FieldAvailability:`); 
console.log(` - day: ${bookingDate.toLocaleString('vi-VN')}`); 
console.log(` - hour: ${startTime} - ${endTime}`); 
console.log(` - price: ${priceObj.price.toLocaleString('en-VN')} VND`); 

console.log("\n3. Creating Bill (booking)..."); 
const bill = new Bill({ 
field_availability_id: availability._id, 
user_name: testUserName, 
user_email: testEmail, 
amount: priceObj.price, 
status: "complete", 
order_time: new Date(), 
reminder_sent: new Map() 
}); 

await bill.save(); 
console.log(`  has been created Bill Success (ID: ${bill._id})`); 
console.log(` - Email: ${testEmail}`); 
console.log(` - Name: ${testUserName}`); 
console.log(` - Status: ${bill.status}`); 

console.log("\n4. Checking and sending email reminder..."); 
console.log(` Time Now: ${now.toLocaleString('vi-VN')}`); 
console.log(` Time booked yard: ${bookingDate.toLocaleString('vi-VN')}`); 
console.log(` Remaining: ${minutesUntilBooking} minutes\n`); 

const reminderOffsets = [30, 20, 10]; 

for (const minutesBefore of reminderOffsets) { 
console.log(`\n--- Checkreminder ${minutesBefore} minutes ---`); 
await checkAndSendReminders(minutesBefore); 

await new Promise(resolve => setTimeout(resolve, 500)); 
} 

console.log("\n5. Check results..."); 
const updatedBill = await Bill.findById(bill._id).lean(); 
console.log(` Reminder has been Sent:`, updatedBill.reminder_sent || "Not yet there"); 

console.log("\n=== complete ===");
console.log(`\n✓ has been created a fake booking Success!`);
console.log(`✓ Please Checkemail: ${testEmail}`);
console.log(`\nNote: Email will only be sent if:`);
console.log(` - EMAIL_USER and EMAIL_PASSWORD have been configured trong .env`);
console.log(` - Time booked yard suitable for reminder milestones (30, 20, 10 minutes)`);
console.log(` - This booking has a time booked yard of ${minutesUntilBooking} minutes`);
console.log(` - So the 10-minute email will be sent (if email has been configured)`);

console.log(`\n⚠️ data test has been created:`);
console.log(` - Bill ID: ${bill._id}`);
console.log(` - FieldAvailability ID: ${availability._id}`);
console.log(` You can delete them after the test is done.`);

process.exit(0);
} catch (error) {
console.error("✗ Error when simulating booking:", error);
process.exit(1);
}
};

// Run simulation
simulateBooking();