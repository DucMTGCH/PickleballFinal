const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const cookieParser = require("cookie-parser");
const app = express();
const morgan = require("morgan");
const cron = require("node-cron");
const connectDB = require("./config/configDatabase");
const { createServer } = require("http");
//const Bill = require('./models/Bill');

const { Server } = require("socket.io");
const Comment = require("./models/Comment");
const socketIO = require("./socket");
const bodyParser = require("body-parser");

const config = require("../configzlp.json");
const CryptoJS = require("crypto-js");

const axios = require("axios").default;
const moment = require("moment"); // npm install moment
const qs = require("qs");

const fieldRoutes = require("./routes/FieldRoutes");

const tournamentRoutes = require("./routes/TournamentRoutes");

const adminRoutes = require("./routes/AdminRoutes");

const ownerRoutes = require("./routes/OwnerRoutes");

const imageRoutes = require("./routes/ImgRoutes");

const authRoutes = require("./routes/AuthRoutes");

const paymentRoutes = require("./routes/PaymentRoutes");

const commentRoutes = require("./routes/CommentRoutes");

const fieldAvailabilityRoutes = require("./routes/FieldAvailabilityRoutes");

const paymentOS = require("./routes/PaymentRoutesOS");  

const paymentOwner = require("./routes/PaymentOwnerRoutes");

// config env
dotenv.config();
const port = process.env.PORT || 4000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(cors());
app.use(morgan("common"));
app.use(bodyParser.json());
// connect DB
connectDB();
// import models

// Routes

app.use("/api/fields", fieldRoutes);

app.use("/api/img", imageRoutes);

app.use("/api/admin", adminRoutes);

app.use("/api/tournaments", tournamentRoutes);

app.use("/api/owner", ownerRoutes);

app.use("/api/payment", paymentRoutes);
require("./utils/setPaymentStatus");
require("./utils/bookingReminder").startReminderCron(); // Khởi động cron job nhắc lịch
require("./utils/servicePackageCron").startServicePackageCron(); // Khởi động cron job Checkservice package
app.use("/api/comments", commentRoutes);

app.use("/api/pm",paymentOS) ;

app.use("/api/pmo", paymentOwner);

app.use("/api/field_availability", fieldAvailabilityRoutes);
app.use('/', express.static('public'));
app.get("/", (req, res) => {
  res.send("Project");
});

app.use("/api/auth", authRoutes);

const httpServer = createServer(app);

const io = socketIO.init(httpServer);

httpServer.listen(port, () => {
  console.log(`Server running on port ${port}`);
});

