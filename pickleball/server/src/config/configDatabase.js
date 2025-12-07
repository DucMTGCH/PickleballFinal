const mongoose = require("mongoose");
const dbConnect = () => {
  mongoose
    .connect(process.env.MONGODB_URI, {
    })
    .then(() => {
      console.log("Kết nối Success with MongoDB qua Mongoose!");
    })
    .catch((err) => {
      console.error("Error kết nối:", err);
    });
};

module.exports = dbConnect;
