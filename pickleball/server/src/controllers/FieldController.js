const Field = require("../models/Field");
const Owner = require("../models/Owner");
const Pagination = require("../utils/Pagination");
const { processFieldImage, getProfilePicture } = require('../utils/ProcessIMG')
const { authenticateUser } = require("../utils/checkOwner");

const parseCoordinate = (value) => {
  if (value === undefined || value === null || value === "") return null;
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const buildGeoLocation = (latitude, longitude) => {
  const lat = parseCoordinate(latitude);
  const lng = parseCoordinate(longitude);
  if (lat === null || lng === null) return null;
  return {
    type: "Point",
    coordinates: [lng, lat], // GeoJSON expects [lng, lat]
  };
};

// Function to get all sport fields with pagination
const getAllFields = async (req, res) => {
  try {
    // Take query parameter từ request with Checkkỹ giá trị page và limit
    const { type } = req.query;

    // Chỉ Take giá trị page và limit whenchúng valid (lớn hơn 0)
    const page =
      req.query.page && req.query.page > 0 ? parseInt(req.query.page) : 1;
    const limit =
      req.query.limit && req.query.limit > 0 ? parseInt(req.query.limit) : 9;

    // Tạo query object để chứa điều kiện lọc
    let query = {};

    if (type) {
      query.type = type;
    }

    // Khởi tạo đối tượng Pagination with query và sử dụng populate để Take information owner
    const pagination = new Pagination(
      Field.find(query).populate({
        path: "owner_id",
        select: "business_name address phone_number email",
      }),
      page,
      limit
    );

    // Thực hiện phân trang và trả về kết quả
    const paginatedFields = await pagination.paginate();

    // Đếm tổng số yard theo loại
    const totalFieldsByType = await Field.aggregate([
      {
        $group: {
          _id: "$type", // Nhóm theo loại yard (type)
          total: { $sum: 1 }, // Đếm tổng số yard của mỗi loại
        },
      },
      { $sort: { _id: 1 } }, // Sắp xếp theo type (or _id trong MongoDB)
    ]);

    res.status(200).json({ paginatedFields, totalFieldsByType });
  } catch (err) {
    res.status(500).json({ message: "Server Error" });
  }
};


const getFieldById = async (req, res) => {
  try {
    const fieldId = req.params.id;

    if (fieldId) {
      const field = await Field.findById(fieldId).populate({
        path: "owner_id",
        select: "business_name address phone_number email",
      });

      if (!field) {
        return res.status(404).json({ message: "Field not found" });
      }

      return res.status(200).json(field);
    }

    res.status(400).json({ message: "Invalid field ID" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Tìm kiếm yard theo type, name or location
const searchFields = async (req, res) => {
  try {
    const { type = "all", name = "", location = "", page, limit } = req.query;

    // Khởi tạo giá trị phân trang
    const currentPage = page && page > 0 ? parseInt(page) : 1;
    const perPage = limit && limit > 0 ? parseInt(limit) : 9;

    // Khởi tạo điều kiện tìm kiếm
    const searchConditions = [];

    // Add điều kiện type nếu khác "all"
    if (type !== "all" && type.trim() !== "") {
      searchConditions.push({ type });
    }

    // Add điều kiện name nếu no phải chuỗi rỗng
    if (name.trim() !== "") {
      searchConditions.push({ name: { $regex: name, $options: "i" } });
    }

    // Add điều kiện location nếu no phải chuỗi rỗng
    if (location.trim() !== "") {
      searchConditions.push({ location: { $regex: location, $options: "i" } });
    }

    // Nếu no có điều kiện nào và type="all", bỏ qua điều kiện lọc
    const query = searchConditions.length > 0 ? { $and: searchConditions } : {};

    // Tìm kiếm yard theo điều kiện
    const fieldsQuery = Field.find(query).populate({
      path: "owner_id",
      select: "business_name address phone_number email",
    });

    // Khởi tạo phân trang
    const pagination = new Pagination(fieldsQuery, currentPage, perPage);
    const paginatedResults = await pagination.paginate();

    // Trả về kết quả
    res.status(200).json({
      message: "Tìm kiếm Success",
      data: paginatedResults,
    });
  } catch (error) {
    console.error("Error in searchFields:", error);
    res.status(500).json({ error: error.message });
  }
};

const getFieldsNear = async (req, res) => {
  try {
    const { lat, lng, radiusKm = 20 } = req.query;

    if (
      lat === undefined ||
      lng === undefined ||
      isNaN(parseFloat(lat)) ||
      isNaN(parseFloat(lng))
    ) {
      return res.status(400).json({
        EC: 0,
        EM: "Missing or incorrect lat/lng format",
      });
    }

    const radiusMeters = parseFloat(radiusKm) * 1000;

    const fields = await Field.aggregate([
      {
        $geoNear: {
          near: {
            type: "Point",
            coordinates: [parseFloat(lng), parseFloat(lat)],
          },
          distanceField: "distance",
          maxDistance: radiusMeters,
          spherical: true,
          key: "geo_location",
          query: { availability_status: true, geo_location: { $ne: null } },
        },
      },
      {
        $project: {
          name: 1,
          location: 1,
          type: 1,
          description: 1,
          images: 1,
          geo_location: 1,
          max_slots: 1,
          distance: 1,
        },
      },
      { $sort: { distance: 1 } },
    ]);

    res.status(200).json({
      EC: 1,
      data: fields,
    });
  } catch (error) {
    res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};


//CRUD Fields

const addField = async (req, res) => {
  try {
    const auth = authenticateUser(req, res, ["owner"]);
    if (!auth) return; // Nếu xác thực fail, authenticateUser has been phản hồi
    const owner_id = auth.id;

    const owner = await Owner.findById(owner_id);
    if (!owner || owner.account_status !== "active") {
      return res.status(403).json({
        EC: 0,
        EM: "The field owner account is not activated. Please contact the admin.",
      });
    }

    // Checkservice package
    if (!owner.service_package?.package_name) {
      return res.status(403).json({
        EC: 0,
        EM: "You have not registered for a service package. Please register to create a course..",
      });
    }

    // CheckPackage có expired no
    if (owner.service_package.expires_at) {
      const isExpired = new Date(owner.service_package.expires_at) < new Date();
      if (isExpired) {
        return res.status(403).json({
          EC: 0,
          EM: "service package của You has been expired. Please gia hạn để tiếp tục tạo yard.",
        });
      }
    }

    // Checksố yard
    const fieldCount = await Field.countDocuments({ owner_id });
    const ServicePackage = require("../models/ServicePackage");
    const packageInfo = await ServicePackage.findOne({
      name: owner.service_package.package_name,
    });

    if (packageInfo && fieldCount >= packageInfo.max_fields) {
      return res.status(403).json({
        EC: 0,
        EM: `Package ${owner.service_package.package_name} chỉ cho phép tối đa ${packageInfo.max_fields} yard. You has been có ${fieldCount} yard. Please nâng cấp lên Package premium.`,
      });
    }

    const {
      name,
      location,
      type,
      description,
      availability_status,
      max_slots,
      latitude,
      longitude,
    } = req.body;

    const geoLocation = buildGeoLocation(latitude, longitude);

    // Handle ảnh nếu có
    let images = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const processedImage = await processFieldImage(file.buffer);
        images.push(processedImage);
      }
    }

    const newField = new Field({
      owner_id,
      name,
      location,
      type,
      description,
      availability_status,
      images,
      max_slots: max_slots ? parseInt(max_slots) : 8,
      geo_location: geoLocation || undefined,
    });

    await newField.save();

    // Trả về phản hồi with category_name
    res.status(200).json({
      EC: 1,
      EM: "The field has been created",
      newField,
    });
  } catch (error) {
    res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};


const updateField = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      location,
      type,
      description,
      availability_status,
      max_slots,
      imagesToDelete, // list các ảnh cầndelete
      latitude,
      longitude,
    } = req.body;

    const auth = authenticateUser(req, res, ["owner"]);
    if (!auth) return;
    const owner_id = auth.id;

    // Take information trường hiện tại
    const field = await Field.findById(id);
    if (!field) {
      return res.status(404).json({ message: "Field not found" });
    }

    if (field.owner_id.toString() !== owner_id) {
      return res
        .status(403)
        .json({ EC: 0, EM: "No permission to update this field" });
    }

    let images = [...field.images];
    const deletedImages = new Set(); // Sử dụng Set để lưu các ảnh has beendelete

    // Lọc các ảnh cầndelete khỏi mảng images
    let imagesToDeleteParsed = [];
    if (imagesToDelete) {
      try {
        imagesToDeleteParsed = Array.isArray(imagesToDelete)
          ? imagesToDelete
          : JSON.parse(imagesToDelete);
      } catch (error) {
        return res.status(400).json({
          EC: 0,
          EM: "data ảnh cần Delete no valid",
        });
      }
    }

    images = images.filter((imageUrl) => {
      if (
        imagesToDeleteParsed.includes(imageUrl) &&
        !deletedImages.has(imageUrl)
      ) {
        deletedImages.add(imageUrl); // Đánh dấu ảnh has beendelete
        return false; // Loại bỏ ảnh khỏi mảng
      }
      return true; // Giữ lại ảnh trong mảng
    });






    // Add các ảnh mới nếu có
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const processedImage = await processFieldImage(file.buffer);
        images.push(processedImage); // Add ảnh mới vào mảng
      }
    }

    // Update data
    let updateData = {
      name,
      location,
      type,
      description,
      availability_status,
      images,
    };

    const geoLocation = buildGeoLocation(latitude, longitude);
    if (geoLocation) {
      updateData.geo_location = geoLocation;
    }

    // Update max_slots nếu có
    if (max_slots !== undefined) {
      const slots = parseInt(max_slots);
      if (slots >= 1) {
        updateData.max_slots = slots;
      }
    }

    const updatedField = await Field.findByIdAndUpdate(id, updateData, {
      new: true,
    });

    res.status(200).json({
      EC: 1,
      EM: "The yard has been updated",
      updatedField,
    });
  } catch (error) {
    console.error("Update failed:", error);
    res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};



const deleteField = async (req, res) => {
  try {
    const { id } = req.params;

    // Take token từ header
    const auth = authenticateUser(req, res, ["owner"]);
    if (!auth) return;
    const owner_id = auth.id;

    // Tìm field theo id
    const field = await Field.findById(id);
    if (!field) {
      return res.status(404).json({ message: "Field not found" });
    }

    // Checkxem owner_id của field có khớp with owner_id từ token hay no
    if (field.owner_id.toString() !== owner_id) {
      return res.status(403).json({ message: "You are not authorized to delete this field" });
    }

    //delete field
    await Field.findByIdAndDelete(id);

    res.status(200).json({
      EC: 1,
      EM: "yard has been delete",
    });
  } catch (error) {
    res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};

module.exports = {
  getAllFields,
  getFieldById,
  searchFields,
  getFieldsNear,
  addField,
  updateField,
  deleteField,
};