const FieldAvailability = require("../models/Field_Availability");
const Bill = require("../models/Bill");
const Field = require("../models/Field");
const { checkAvailableSlots } = require("../utils/checkSlots");

const getFieldAvailability = async (req, res) => {
  try {
    const { field_id } = req.query;

    if (!field_id) {
      return res.status(400).json({
        EC: 0,
        EM: "Lack field_id",
      });
    }

    const availabilities = await FieldAvailability.find({ field_id }).populate({
      path: "field_id",
      select: "max_slots name",
    });

    if (!availabilities || availabilities.length === 0) {
      return res.status(404).json({
        EC: 0,
        EM: "Not found data",
      });
    }


    // Take information slot cho từng availability
    const result = await Promise.all(
      availabilities.map(async (availability) => {
        const availabilityObj = availability.toObject();
        const slotInfo = await checkAvailableSlots(availability._id);

        // Add information slot
        availabilityObj.max_slots = slotInfo.maxSlots;
        availabilityObj.used_slots = slotInfo.usedSlots;
        availabilityObj.available_slots = slotInfo.availableSlots;
        availabilityObj.is_available = slotInfo.isAvailable;

        // Take list người has been book (nếu có)
        const bookings = await Bill.find({
          field_availability_id: availability._id,
          status: "complete",
        })
          .populate({
            path: "user_id",
            select: "name phone_number",
          })
          .select("user_id order_time");

        availabilityObj.bookings = bookings.map((bill) => ({
          userName: bill.user_id?.name || "N/A",
          phoneNumber: bill.user_id?.phone_number || "N/A",
          orderTime: bill.order_time,
        }));

        return availabilityObj;
      })
    );

    res.status(200).json({
      EC: 1,
      EM: "Take data Success",
      DT: result,
    });
  } catch (error) {
    console.error("Error in getFieldAvailability:", error);
    res.status(500).json({
      EC: 0,
      EM: "Error server",
    });
  }
};
const updateFieldAvailabilityStatus = async (req, res) => {
  try {
    const { id, is_available } = req.body;

    if (!id || is_available === undefined) {
      return res.status(400);
    }

    const availability = await FieldAvailability.findOneAndUpdate(
      {
        _id: id,
      },
      { is_available: is_available },
      { new: true }
    );

    if (!availability) {
      return res.status(404).json({
        EC: 0,
        EM: "Not found data to Update",
      });
    }

    res.status(200).json({
      EC: 1,
      EM: "Update status Success",
      DT: availability,
    });
  } catch (error) {
    console.error("Error in updateFieldAvailabilityStatus:", error);
    res.status(500).json({
      EC: 0,
      EM: "Error server",
    });
  }
};
const deleteFieldAvailability = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400);
    }

    const deletedAvailability = await FieldAvailability.findByIdAndDelete(id);

    if (!deletedAvailability) {
      return res.status(404).json({
        EC: 0,
        EM: "Not found data to delete",
      });
    }

    res.status(200).json({
      EC: 1,
      EM: "Delete time frame Success",
      DT: deletedAvailability,
    });
  } catch (error) {
    console.error("Error in deleteFieldAvailability:", error);
    res.status(500).json({
      EC: 0,
      EM: "Error server",
    });
  }
};
const getBillsUser = async (req, res) => {
  try {
    const { user_id } = req.query;

    if (!user_id) {
      return res.status(400).json({
        EC: 0,
        EM: "lack user_id",
      });
    }

    // Truy vấn bill, sắp xếp theo `order_time` và giới hạn 10 kết quả
    const bills = await Bill.find({
      user_id,
      status: "complete",
      field_availability_id: { $ne: null },
    })
      .sort({ order_time: -1 }) // Sắp xếp giảm dần theo thời gian booked
      .limit(10) // Giới hạn 10 kết quả
      .populate({
        path: "field_availability_id",
        model: "FieldAvailability",
        select: "field_id start_time end_time availability_date", // Chỉ Take các trường cần thiết từ FieldAvailability
        populate: {
          path: "field_id",
          model: "Field", // Liên kết with bảng Field
          select: "name location type", // Take information cần thiết từ Field
        },
      })
      .select("order_time amount status"); // Take ngày booked, số tiền và status từ Bill

    const result = bills.map((bill) => {
      const fieldAvailability = bill.field_availability_id || {};
      const field = fieldAvailability.field_id || {};

      return {
        ten_san: field.name || "N/A",
        dia_diem: field.location || "N/A",
        loai_san: field.type || "N/A",
        khung_gio:
          fieldAvailability.start_time + "-" + fieldAvailability.end_time ||
          "N/A",
        ngay_dat: fieldAvailability.availability_date
          ? new Date(fieldAvailability.availability_date).toLocaleDateString()
          : "N/A",
        gio_dat: bill.order_time
          ? new Date(bill.order_time).toLocaleTimeString()
          : "N/A",
        tong_tien: bill.amount || 0,
      };
    });

    res.status(200).json({
      EC: 1,
      EM: bills.length ? "Take list bill Success" : "Not found bill",
      DT: result,
    });
  } catch (error) {
    console.error("Error whenTake bill theo user_id:", error);
    res.status(500).json({
      EC: 0,
      EM: `Error server: ${error.message}`,
    });
  }
};

const getBillsOwner = async (req, res) => {
  try {
    const { owner_id, page, limit } = req.query;

    if (!owner_id) {
      return res.status(400).json({
        EC: 0,
        EM: "lack owner_id",
      });
    }

    // Define page and limit with default values if not provided
    const currentPage = page && page > 0 ? parseInt(page) : 1;
    const itemsPerPage = limit && limit > 0 ? parseInt(limit) : 10;
    const query = { field_availability_id: { $ne: null } };
    // Query bills with related data
    const bills = await Bill.find(query)
      .sort({ order_time: -1 })
      .populate({
        path: "field_availability_id",
        model: "FieldAvailability",
        select: "field_id start_time end_time availability_date",
        populate: {
          path: "field_id",
          model: "Field",
          match: { owner_id },
          select: "name location type",
        },
      })
      .populate({
        path: "user_id",
        model: "User",
        select: "name email phone_number",
      })
      .select("order_time amount status");

    // Filter bills related to owner_id
    const filteredBills = bills.filter(
      (bill) => bill.field_availability_id?.field_id
    );

    if (!filteredBills || filteredBills.length === 0) {
      return res.status(404).json({
        EC: 0,
        EM: "Not found bill nào",
      });
    }

    // Calculate total items and implement pagination
    const totalItems = filteredBills.length;
    const paginatedBills = filteredBills.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );

    // Format the result
    const result = paginatedBills.map((bill) => {
      const fieldAvailability = bill.field_availability_id;
      const field = fieldAvailability?.field_id;
      const user = bill.user_id;

      return {
        ten_khach_hang: user?.name || "N/A",
        userEmail: user?.email || "N/A",
        userPhone: user?.phone_number || "N/A",
        ten_san: field?.name || "N/A",
        ngay_dat: bill.order_time
          ? new Date(bill.order_time).toLocaleDateString()
          : "N/A",
        gio_dat: bill.order_time
          ? new Date(bill.order_time).toLocaleTimeString()
          : "N/A",
        khung_gio:
          fieldAvailability?.start_time + "-" + fieldAvailability?.end_time ||
          "N/A",
        tong_tien: bill.amount || 0,
        trang_thai: bill.status || "N/A",
      };
    });

    res.status(200).json({
      EC: 1,
      EM: "Take list bill Success",
      pagination: {
        totalItems,
        currentPage,
        itemsPerPage,
        totalPages: Math.ceil(totalItems / itemsPerPage),
      },
      DT: result,
    });
  } catch (error) {
    console.error("Error whenTake bill theo owner_id:", error);
    res.status(500).json({
      EC: 0,
      EM: `Error server: ${error.message}`,
    });
  }
};
const getBillsOwnerAdmin = async (req, res) => {
  try {
    const { user_id, page, limit } = req.query;

    if (!user_id) {
      return res.status(400).json({
        EC: 0,
        EM: "lack user_id",
      });
    }

    // Định nghĩa page và limit with giá trị mặc định
    const currentPage = page && page > 0 ? parseInt(page) : 1;
    const itemsPerPage = limit && limit > 0 ? parseInt(limit) : 10;

    // Tìm bill từ bảng Bill theo user_id
    const query = { user_id }; // Điều kiện tìm kiếm theo user_id
    const totalItems = await Bill.countDocuments(query); // Tổng số bill
    const bills = await Bill.find(query)
      .sort({ order_time: -1 }) // Sắp xếp giảm dần theo thời gian booked
      .skip((currentPage - 1) * itemsPerPage) // Bỏ qua các bản ghi before
      .limit(itemsPerPage) // Giới hạn số lượng bản ghi
      .select("user_name user_email description order_time amount status"); // Chọn các trường cần thiết

    if (!bills || bills.length === 0) {
      return res.status(404).json({
        EC: 0,
        EM: "Not found bill nào",
      });
    }

    // Format kết quả
    const result = bills.map((bill) => ({
      name: bill.user_name || "N/A",
      userEmail: bill.user_email || "N/A",
      description: bill.description || "N/A",
      ngay_dat: bill.order_time
        ? new Date(bill.order_time).toLocaleDateString()
        : "N/A",
      gio_dat: bill.order_time
        ? new Date(bill.order_time).toLocaleTimeString()
        : "N/A",
      tong_tien: bill.amount || 0,
      trang_thai: bill.status || "N/A",
    }));

    // Phản hồi data
    res.status(200).json({
      EC: 1,
      EM: "Take list bill Success",
      pagination: {
        totalItems,
        currentPage,
        itemsPerPage,
        totalPages: Math.ceil(totalItems / itemsPerPage),
      },
      DT: result,
    });
  } catch (error) {
    console.error("Error whenTake bill theo user_id:", error);
    res.status(500).json({
      EC: 0,
      EM: `Error server: ${error.message}`,
    });
  }
};
const getBillsAdmin = async (req, res) => {
  try {
    const { page, limit } = req.query;

    // Định nghĩa page và limit with giá trị mặc định
    const currentPage = page && page > 0 ? parseInt(page) : 1;
    const itemsPerPage = limit && limit > 0 ? parseInt(limit) : 10;

    // Tìm bill có field_availability_id = null
    const query = { field_availability_id: null }; // Điều kiện tìm kiếm
    const totalItems = await Bill.countDocuments(query); // Tổng số bill
    const bills = await Bill.find(query)
      .sort({ order_time: -1 }) // Sắp xếp giảm dần theo thời gian booked
      .skip((currentPage - 1) * itemsPerPage) // Bỏ qua các bản ghi before
      .limit(itemsPerPage) // Giới hạn số lượng bản ghi
      .select("user_name user_email description order_time amount status"); // Chọn các trường cần thiết

    if (!bills || bills.length === 0) {
      return res.status(404).json({
        EC: 0,
        EM: "Not found bill nào with field_availability_id = null",
      });
    }

    // Format kết quả
    const result = bills.map((bill) => ({
      name: bill.user_name || "N/A",
      userEmail: bill.user_email || "N/A",
      description: bill.description || "N/A",
      ngay_dat: bill.order_time
        ? new Date(bill.order_time).toLocaleDateString()
        : "N/A",
      gio_dat: bill.order_time
        ? new Date(bill.order_time).toLocaleTimeString()
        : "N/A",
      tong_tien: bill.amount || 0,
      trang_thai: bill.status || "N/A",
    }));

    // Phản hồi data
    res.status(200).json({
      EC: 1,
      EM: "Take list bill Success",
      pagination: {
        totalItems,
        currentPage,
        itemsPerPage,
        totalPages: Math.ceil(totalItems / itemsPerPage),
      },
      DT: result,
    });
  } catch (error) {
    console.error("Error whenTake bill:", error);
    res.status(500).json({
      EC: 0,
      EM: `Error server: ${error.message}`,
    });
  }
};

module.exports = {
  getFieldAvailability,
  updateFieldAvailabilityStatus,
  deleteFieldAvailability,
  getBillsUser,
  getBillsOwner,
  getBillsOwnerAdmin,
  getBillsAdmin,
};
