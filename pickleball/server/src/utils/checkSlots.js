const Bill = require("../models/Bill");
const Field = require("../models/Field");
const FieldAvailability = require("../models/Field_Availability");

/**
 * Checksố slot còn lại cho một FieldAvailability
 * @param {String} fieldAvailabilityId - ID của FieldAvailability
 * @returns {Object} { availableSlots, maxSlots, isAvailable }
 */
const checkAvailableSlots = async (fieldAvailabilityId) => {
  try {
    // Take FieldAvailability và populate field_id để Take max_slots
    const availability = await FieldAvailability.findById(
      fieldAvailabilityId
    ).populate({
      path: "field_id",
      select: "max_slots",
    });

    if (!availability || !availability.field_id) {
      return {
        error: "Not found FieldAvailability",
        availableSlots: 0,
        maxSlots: 0,
        isAvailable: false,
      };
    }

    const maxSlots = availability.field_id.max_slots || 8;

    // Đếm số Bill có status = "complete" cho FieldAvailability này
    const usedSlots = await Bill.countDocuments({
      field_availability_id: fieldAvailabilityId,
      status: { $in: ["pending", "complete"] },
    });

    const availableSlots = maxSlots - usedSlots;
    const isAvailable = availableSlots > 0;

    return {
      availableSlots: Math.max(0, availableSlots),
      maxSlots,
      usedSlots,
      isAvailable,
    };
  } catch (error) {
    console.error("Error checking slots:", error);
    return {
      error: error.message,
      availableSlots: 0,
      maxSlots: 0,
      isAvailable: false,
    };
  }
};

module.exports = { checkAvailableSlots };

