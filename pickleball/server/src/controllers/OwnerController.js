const Field = require("../models/Field");
const Bill = require("../models/Bill");
const FieldAvailability = require("../models/Field_Availability");
const Owner = require("../models/Owner");
const Pagination = require("../utils/Pagination");
const { authenticateUser } = require("../utils/checkOwner");

const ensureOwnerOwnsField = async (field_id, owner_id) => {
  const field = await Field.findById(field_id);
  if (!field) {
    return { error: { status: 404, message: "Not found yard" } };
  }

  if (field.owner_id.toString() !== owner_id) {
    return { error: { status: 403, message: "No permission to operate on this yard" } };
  }

  return { field };
};

const getFieldsByOwnerId = async (req, res) => {
  try {
    const auth = authenticateUser(req, res, ["owner"]);
    if (!auth) return;
    const owner_id = auth.id;

    const page = req.query.page || 1;
    const limit = req.query.limit || 9;

    const fieldsQuery = Field.find({ owner_id });
    const pagination = new Pagination(fieldsQuery, page, limit);
    const paginatedResults = await pagination.paginate();

    res.status(200).json(paginatedResults);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getFieldPriceSlots = async (req, res) => {
  const { field_id } = req.query; // Get field_id from query parameters

  try {
    const auth = authenticateUser(req, res, ["owner"]);
    if (!auth) return;
    const owner_id = auth.id;

    if (!field_id) {
      return res.status(400).json({ EC: 0, EM: "field_id is need" });
    }

    const { error, field } = await ensureOwnerOwnsField(field_id, owner_id);
    if (error) {
      return res.status(error.status).json({ EC: 0, EM: error.message });
    }

    // Return the price array containing all price slots
    res.status(200).json({
      EC: 1,
      EM: "list priceSlot Success",
      priceSlots: field.price,
    });
  } catch (error) {
    console.error("Error in getFieldPriceSlots:", error);
    res.status(500).json({
      EC: 0,
      EM: "Error whenTake list priceSlot",
    });
  }
};

const addPriceSlot = async (req, res) => {
  const { field_id, startHour, endHour, price, is_weekend } = req.body;

  try {
    const auth = authenticateUser(req, res, ["owner"]);
    if (!auth) return;
    const owner_id = auth.id;

    if (!field_id) {
      return res.status(400).json({ EC: 0, EM: "field_id is required" });
    }

    const { error, field } = await ensureOwnerOwnsField(field_id, owner_id);
    if (error) {
      return res.status(error.status).json({ EC: 0, EM: error.message });
    }

    if (!Array.isArray(field.price)) {
      field.price = [];
    }

    const isConflict = field.price.some(
      (existingSlot) =>
        existingSlot.is_weekend === is_weekend &&
        ((startHour >= existingSlot.startHour &&
          startHour < existingSlot.endHour) ||
          (endHour > existingSlot.startHour &&
            endHour <= existingSlot.endHour) ||
          (existingSlot.startHour >= startHour &&
            existingSlot.endHour <= endHour))
    );

    if (isConflict) {
      return res.status(400).json({
        EC: 0,
        EM: "The entered time slot overlaps with an existing time slot..",
      });
    }

    const newPriceSlot = { startHour, endHour, price, is_weekend };
    field.price.push(newPriceSlot);
    await field.save();

    res.status(200).json({
      EC: 1,
      EM: "Add Time Successfully.",
      priceSlot: newPriceSlot,
    });
  } catch (error) {
    console.error("Error in addPriceSlot:", error);
    res.status(500).json({
      EC: 0,
      EM: "Error when add time.",
    });
  }
};

const generateAvailabilityRecords = async (req, res) => {
  const { field_id, startDate, endDate } = req.body;

  try {
    const auth = authenticateUser(req, res, ["owner"]);
    if (!auth) return;
    const owner_id = auth.id;

    if (!field_id) {
      return res.status(400).json({ EC: 0, EM: "field_id is required" });
    }

    const { error, field } = await ensureOwnerOwnsField(field_id, owner_id);
    if (error) {
      return res.status(error.status).json({ EC: 0, EM: error.message });
    }

    const fieldAvailabilityRecords = [];
    const timeSlots = [
      "05:00",
      "05:30",
      "06:00",
      "06:30",
      "07:00",
      "07:30",
      "08:00",
      "08:30",
      "09:00",
      "09:30",
      "10:00",
      "10:30",
      "11:00",
      "11:30",
      "12:00",
      "12:30",
      "13:00",
      "13:30",
      "14:00",
      "14:30",
      "15:00",
      "15:30",
      "16:00",
      "16:30",
      "17:00",
      "17:30",
      "18:00",
      "18:30",
      "19:00",
      "19:30",
      "20:00",
      "20:30",
      "21:00",
      "21:30",
      "22:00",
    ];

    const start = new Date(startDate);
    const end = new Date(endDate);

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const isWeekend = d.getDay() === 0 || d.getDay() === 6;

      for (const priceSlot of field.price) {
        if (priceSlot.is_weekend !== isWeekend) continue;

        for (let index = 0; index < timeSlots.length; index++) {
          const startTime = timeSlots[index];
          if (
            startTime >= priceSlot.startHour &&
            startTime < priceSlot.endHour
          ) {
            // Check if a record already exists for this date, time, and field
            const existingRecord = await FieldAvailability.findOne({
              field_id,
              availability_date: d,
              start_time: startTime,
              end_time: timeSlots[index + 2] || "23:00",
            });

            if (!existingRecord) {
              fieldAvailabilityRecords.push({
                field_id,
                availability_date: new Date(d),
                start_time: startTime,
                end_time: timeSlots[index + 2] || "23:00",
                is_available: true,
                price: priceSlot.price,
                price_id: priceSlot._id,
              });
            }

            index += 1;
          }
        }
      }
    }

    if (fieldAvailabilityRecords.length > 0) {
      await FieldAvailability.insertMany(fieldAvailabilityRecords);
    }

    res.status(200).json({
      EC: 1,
      EM: "Added time slot records successfully.",
    });
  } catch (error) {
    console.error("Error in generateAvailabilityRecords:", error);
    res.status(500).json({
      EC: 0,
      EM: "Error creating time slot records.",
    });
  }
};

const updateFieldRate = async (req, res) => {
  const { field_id, price_id, newPrice } = req.body;

  try {
    const auth = authenticateUser(req, res, ["owner"]);
    if (!auth) return;
    const owner_id = auth.id;

    if (!field_id) {
      return res.status(400).json({ EC: 0, EM: "field_id is required" });
    }

    const { error, field } = await ensureOwnerOwnsField(field_id, owner_id);
    if (error) {
      return res.status(error.status).json({ EC: 0, EM: error.message });
    }

    // Locate the specific time slot to update in the field's price array using price_id
    const slotIndex = field.price.findIndex(
      (slot) => slot._id.toString() === price_id
    );

    if (slotIndex === -1) {
      return res.status(404).json({
        EC: 0,
        EM: "No time group found to update",
      });
    }

    // Update the price of the found time slot
    field.price[slotIndex].price = newPrice;
    await field.save();

    // Update all matching FieldAvailability records with the new price
    await FieldAvailability.updateMany(
      {
        field_id,
        price_id,
      },
      { $set: { price: newPrice } }
    );

    res.status(200).json({
      EC: 1,
      EM: "Time frame price update successful",
    });
  } catch (error) {
    console.error("Error in updateFieldRate:", error);
    res.status(500).json({
      EC: 0,
      EM: "Error updating time frame price",
    });
  }
};

const deleteFieldRate = async (req, res) => {
  const { field_id, price_id } = req.body;

  try {
    const auth = authenticateUser(req, res, ["owner"]);
    if (!auth) return;
    const owner_id = auth.id;

    if (!field_id) {
      return res.status(400).json({ EC: 0, EM: "field_id is required" });
    }

    const { error, field } = await ensureOwnerOwnsField(field_id, owner_id);
    if (error) {
      return res.status(error.status).json({ EC: 0, EM: error.message });
    }

    // Remove the specified time slot from the field's price array using price_id
    const updatedPriceArray = field.price.filter(
      (slot) => slot._id.toString() !== price_id
    );

    if (updatedPriceArray.length === field.price.length) {
      return res
        .status(404)
        .json({ message: "No time group found to delete" });
    }

    field.price = updatedPriceArray;
    await field.save();

    // Delete all matching FieldAvailability records with the price_id
    await FieldAvailability.deleteMany({
      field_id,
      price_id,
    });

    res.status(200).json({
      EC: 1,
      EM: "Delete group now successful",
    });
  } catch (error) {
    console.error("Error in deleteFieldRate:", error);
    res.status(500).json({
      EC: 0,
      EM: "Error when deleting time group",
    });
  }
};

const getPaymentConfig = async (req, res) => {
  try {
    const auth = authenticateUser(req, res, ["owner"]);
    if (!auth) return;

    const owner = await Owner.findById(auth.id).select("payment_keys");
    if (!owner) {
      return res.status(404).json({
        EC: 0,
        EM: "No information found on the stadium owner",
      });
    }

    res.status(200).json({
      EC: 1,
      EM: "Get payment configuration information successfully",
      DT: owner.payment_keys || {
        client_id: "",
        api_key: "",
        checksum_key: "",
      },
    });
  } catch (error) {
    console.error("Error in getPaymentConfig:", error);
    res.status(500).json({
      EC: 0,
      EM: "Error while retrieving payment configuration",
    });
  }
};

const updatePaymentConfig = async (req, res) => {
  try {
    const auth = authenticateUser(req, res, ["owner"]);
    if (!auth) return;

    const { client_id, api_key, checksum_key } = req.body;

    if (!client_id || !api_key || !checksum_key) {
      return res.status(400).json({
        EC: 0,
        EM: "Please enter full Client ID, API Key and Checksum Key",
      });
    }

    const owner = await Owner.findById(auth.id);
    if (!owner) {
      return res.status(404).json({
        EC: 0,
        EM: "No information found on the stadium owner",
      });
    }

    owner.payment_keys = {
      client_id: client_id.trim(),
      api_key: api_key.trim(),
      checksum_key: checksum_key.trim(),
    };
    await owner.save();

    res.status(200).json({
      EC: 1,
      EM: "Payment configuration updated successfully",
      DT: owner.payment_keys,
    });
  } catch (error) {
    console.error("Error in updatePaymentConfig:", error);
    res.status(500).json({
      EC: 0,
      EM: "Error while updating payment configuration",
    });
  }
};



const getRevenue = async (req, res) => {
  try {
    const { field_id, type, month, year } = req.query;
    const auth = authenticateUser(req, res, ["owner"]);
    if (!auth) return;
    const owner_id = auth.id;

    // Input validation
    if (!type) {
      return res.status(400).json({ EC: 1, EM: 'type is required (month or year).' });
    }

    const now = new Date();
    const defaultMonth = now.getMonth() + 1;
    const defaultYear = now.getFullYear();

    // Set up start and end date
    let startDate, endDate, prevStartDate, prevEndDate;
    if (type === 'month') {
      const inputMonth = parseInt(month || defaultMonth, 10);
      const inputYear = parseInt(year || defaultYear, 10);

      startDate = new Date(inputYear, inputMonth - 1, 1);
      endDate = new Date(inputYear, inputMonth, 0);
      endDate.setHours(23, 59, 59, 999);

      // Previous month range
      if (inputMonth === 1) {
        prevStartDate = new Date(inputYear - 1, 11, 1);
        prevEndDate = new Date(inputYear - 1, 11, 31);
      } else {
        prevStartDate = new Date(inputYear, inputMonth - 2, 1);
        prevEndDate = new Date(inputYear, inputMonth - 1, 0);
      }
      prevEndDate.setHours(23, 59, 59, 999);
    } else if (type === 'year') {
      const inputYear = parseInt(year || defaultYear, 10);

      startDate = new Date(inputYear, 0, 1);
      endDate = new Date(inputYear, 11, 31);
      endDate.setHours(23, 59, 59, 999);

      // Previous year range
      prevStartDate = new Date(inputYear - 1, 0, 1);
      prevEndDate = new Date(inputYear - 1, 11, 31);
      prevEndDate.setHours(23, 59, 59, 999);
    } else {
      return res.status(400).json({ EC: 1, EM: 'type must be  "month" or "year".' });
    }

    // Get Field IDs based on owner_id or specific field_id
    let fieldIds = [];
    let fields = [];
    if (field_id && field_id !== 'all') {
      const { error, field } = await ensureOwnerOwnsField(field_id, owner_id);
      if (error) {
        return res.status(error.status).json({ EC: 0, EM: error.message });
      }
      fieldIds = [field._id];
      fields = [field];
    } else {
      fields = await Field.find({ owner_id: owner_id }).select('_id name');
      fieldIds = fields.map(field => field._id);

      if (!fieldIds.length) {
        return res.status(404).json({ EC: 2, EM: 'Not found yard belong owner yard this.' });
      }
    }

    // Get Field Availability IDs
    const fieldAvailabilities = await FieldAvailability.find({ field_id: { $in: fieldIds } }).select('_id field_id');
    const fieldAvailabilityIds = fieldAvailabilities.map(fa => fa._id);

    if (!fieldAvailabilityIds.length) {
      return res.status(404).json({ EC: 3, EM: 'Not found time frame available.' });
    }

    // Build match condition for current and previous period
    const matchConditionCurrent = {
      field_availability_id: { $in: fieldAvailabilityIds },
      order_time: { $gte: startDate, $lte: endDate },
      status: "complete", // Only include completed bills
    };

    const matchConditionPrevious = {
      field_availability_id: { $in: fieldAvailabilityIds },
      order_time: { $gte: prevStartDate, $lte: prevEndDate },
      status: "complete", // Only include completed bills
    };

    // Aggregate revenue for current period
    const revenueData = await Bill.aggregate([
      { $match: matchConditionCurrent },
      {
        $project: {
          amount: 1,
          order_time: 1,
          groupKey: type === 'month' ? { $dayOfMonth: "$order_time" } : { $month: "$order_time" },
          field_availability_id: 1
        }
      },
      {
        $group: {
          _id: "$groupKey",
          totalRevenue: { $sum: "$amount" }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const totalRevenue = revenueData.reduce((sum, item) => sum + item.totalRevenue, 0);

    // Aggregate revenue for previous period
    const previousRevenueData = await Bill.aggregate([
      { $match: matchConditionPrevious },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$amount" }
        }
      }
    ]);

    const previousRevenue = previousRevenueData.length ? previousRevenueData[0].totalRevenue : 0;
    const difference = totalRevenue - previousRevenue;
    const revenuePercentage = (previousRevenue === 0) 
    ? (totalRevenue === 0 ? 0 : 100) 
    : parseFloat(((difference / previousRevenue) * 100).toFixed(2));


    // Format the result
    const breakdown = revenueData.map(item => {
      let key;
      if (type === 'month') {
        const specificDate = new Date(startDate);
        specificDate.setDate(item._id);
        key = specificDate.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit' });
      } else {
        key = `Month ${item._id}`;
      }
      return { key, "Doanh thu": item.totalRevenue };
    });

    // Top 3 Fields Logic
    let topFields = [];
    if (field_id === 'all') {
      const fieldRevenueData = await Bill.aggregate([
        { $match: matchConditionCurrent },
        {
          $lookup: {
            from: 'fieldavailabilities',
            localField: 'field_availability_id',
            foreignField: '_id',
            as: 'availability'
          }
        },
        { $unwind: "$availability" },
        {
          $group: {
            _id: "$availability.field_id",
            totalRevenue: { $sum: "$amount" }
          }
        },
        { $sort: { totalRevenue: -1 } },
        { $limit: 3 }
      ]);

      topFields = fieldRevenueData.map(fr => {
        const field = fields.find(f => f._id.toString() === fr._id.toString());
        return {
          fieldName: field ? field.name : 'N/A',
          totalRevenue: fr.totalRevenue
        };
      });
    }

    const result = {
      totalRevenue,
      previousRevenue,
      difference,
      revenuePercentage,
      breakdown,
      topFields
    };

    res.status(200).json({ EC: 0, EM: 'Success', data: result });
  } catch (error) {
    console.error('Error in getRevenue:', error);
    res.status(500).json({ EC: 99, EM: 'Error owner', error: error.message });
  }
};

const getBookings = async (req, res) => {
  try {
    const { field_id, type, month, year } = req.query;
    const auth = authenticateUser(req, res, ["owner"]);
    if (!auth) return;
    const owner_id = auth.id;

    // Validate required inputs
    if (!type) {
      return res.status(400).json({ EC: 1, EM: 'type is required (month or year).' });
    }

    const now = new Date();
    const defaultMonth = now.getMonth() + 1;
    const defaultYear = now.getFullYear();

    // Set up date ranges
    let startDate, endDate, prevStartDate, prevEndDate;
    if (type === 'month') {
      const inputMonth = parseInt(month || defaultMonth, 10);
      const inputYear = parseInt(year || defaultYear, 10);

      startDate = new Date(inputYear, inputMonth - 1, 1);
      endDate = new Date(inputYear, inputMonth, 0);
      endDate.setHours(23, 59, 59, 999);

      // Calculate previous month range
      if (inputMonth === 1) {
        prevStartDate = new Date(inputYear - 1, 11, 1);
        prevEndDate = new Date(inputYear - 1, 11, 31);
      } else {
        prevStartDate = new Date(inputYear, inputMonth - 2, 1);
        prevEndDate = new Date(inputYear, inputMonth - 1, 0);
      }
      prevEndDate.setHours(23, 59, 59, 999);
    } else if (type === 'year') {
      const inputYear = parseInt(year || defaultYear, 10);

      startDate = new Date(inputYear, 0, 1);
      endDate = new Date(inputYear, 11, 31);
      endDate.setHours(23, 59, 59, 999);

      // Previous year range
      prevStartDate = new Date(inputYear - 1, 0, 1);
      prevEndDate = new Date(inputYear - 1, 11, 31);
      prevEndDate.setHours(23, 59, 59, 999);
    } else {
      return res.status(400).json({ EC: 1, EM: 'type must be "month" or "year".' });
    }

    // Retrieve Field IDs based on owner_id or specific field_id
    let fieldIds = [];
    let fields = [];
    if (field_id && field_id !== 'all') {
      const { error, field } = await ensureOwnerOwnsField(field_id, owner_id);
      if (error) {
        return res.status(error.status).json({ EC: 0, EM: error.message });
      }
      fieldIds = [field._id];
      fields = [field];
    } else {
      fields = await Field.find({ owner_id: owner_id }).select('_id name');
      fieldIds = fields.map(field => field._id);

      if (!fieldIds.length) {
        return res.status(404).json({ EC: 2, EM: 'No yard found belonging to this owner.' });
      }
    }

    // Retrieve Field Availability IDs
    const fieldAvailabilities = await FieldAvailability.find({ field_id: { $in: fieldIds } }).select('_id field_id');
    const fieldAvailabilityIds = fieldAvailabilities.map(fa => fa._id);

    if (!fieldAvailabilityIds.length) {
      return res.status(404).json({ EC: 3, EM: 'Not found time frame khả dụng nào.' });
    }

    // Build match conditions for current and previous periods
    const matchConditionCurrent = {
      field_availability_id: { $in: fieldAvailabilityIds },
      order_time: { $gte: startDate, $lte: endDate },
      status: 'complete',
    };

    const matchConditionPrevious = {
      field_availability_id: { $in: fieldAvailabilityIds },
      order_time: { $gte: prevStartDate, $lte: prevEndDate },
      status: 'complete',
    };

    // Fetch booking data for current period
    const bookingData = await Bill.aggregate([
      { $match: matchConditionCurrent },
      {
        $project: {
          order_time: 1,
          groupKey: type === 'month' ? { $dayOfMonth: "$order_time" } : { $month: "$order_time" },
          field_availability_id: 1
        }
      },
      {
        $group: {
          _id: "$groupKey",
          totalBookings: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const totalBookings = bookingData.reduce((sum, item) => sum + item.totalBookings, 0);

    // Fetch booking data for previous period
    const previousBookingData = await Bill.aggregate([
      { $match: matchConditionPrevious },
      {
        $group: {
          _id: null,
          totalBookings: { $sum: 1 }
        }
      }
    ]);

    const previousBookings = previousBookingData.length ? previousBookingData[0].totalBookings : 0;
    const bookingDifference = totalBookings - previousBookings;
    const bookingPercentage = (previousBookings === 0) 
    ? (totalBookings === 0 ? 0 : 100) 
    : parseFloat(((bookingDifference / previousBookings) * 100).toFixed(2));
  
    // Format breakdown
    const breakdown = bookingData.map(item => {
      let key;
      if (type === 'month') {
        const specificDate = new Date(startDate);
        specificDate.setDate(item._id);
        key = specificDate.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit' });
      } else {
        key = `Month ${item._id}`;
      }
      return { key, "Số lượt booked": item.totalBookings };
    });

   // Get Top 3 Fields by Revenue
    let topFields = [];
    if (field_id === 'all') {
    const fieldBookingData = await Bill.aggregate([
      { $match: matchConditionCurrent },
      {
        $lookup: {
          from: 'fieldavailabilities',
          localField: 'field_availability_id',
          foreignField: '_id',
          as: 'availability'
        }
      },
      { $unwind: "$availability" },
      {
        $group: {
          _id: "$availability.field_id",
          totalBookings: { $sum: 1 }
        }
      },
      { $sort: { totalBookings: -1 } },
      { $limit: 3 }
    ]);

    topFields = fieldBookingData.map(fb => {
      const field = fields.find(f => f._id.toString() === fb._id.toString());
      return {
        fieldName: field ? field.name : 'N/A',
        totalBookings: fb.totalBookings
      };
    });
  }
    // Prepare response
    const result = {
      totalBookings,
      previousBookings,
      bookingDifference,
      bookingPercentage,
      breakdown,
      topFields
    };

    res.status(200).json({ EC: 0, EM: 'Success', data: result });
  } catch (error) {
    console.error('Error in getBookings:', error);
    res.status(500).json({ EC: 99, EM: 'Error máy owner', error: error.message });
  }
};


module.exports = {
  getFieldsByOwnerId,
  getFieldsByOwnerId,
  generateAvailabilityRecords,
  addPriceSlot,
  updateFieldRate,
  deleteFieldRate,
  getFieldPriceSlots,
  getRevenue ,
  getBookings,
  getPaymentConfig,
  updatePaymentConfig,
};
