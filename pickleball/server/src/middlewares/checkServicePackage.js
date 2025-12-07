const Owner = require("../models/Owner");
const Field = require("../models/Field");
const ServicePackage = require("../models/ServicePackage");

/**
 * Middleware Checkservice package của owner yard
 * - CheckPackage có expired no
 * - Checksố yard có vượt quá giới hạn no
 */
const checkServicePackage = async (req, res, next) => {
  try {
    const owner_id = req.user?.id;
    if (!owner_id) {
      return res.status(401).json({
        EC: 0,
        EM: "Unauthorized",
      });
    }

    const owner = await Owner.findById(owner_id);
    if (!owner) {
      return res.status(404).json({
        EC: 0,
        EM: "Not found owner yard",
      });
    }

    // Checkservice package
    if (!owner.service_package?.package_name) {
      return res.status(403).json({
        EC: 0,
        EM: "You Not yet registed service package. Please registed để tiếp tục sử dụng.",
      });
    }

    // CheckPackage có expired no
    if (owner.service_package.expires_at) {
      const isExpired = new Date(owner.service_package.expires_at) < new Date();
      if (isExpired) {
        return res.status(403).json({
          EC: 0,
          EM: "service package of You has been expired. Please renew for continued use.",
        });
      }
    }

    // Checksố yard
    const fieldCount = await Field.countDocuments({ owner_id });
    const packageInfo = await ServicePackage.findOne({
      name: owner.service_package.package_name,
    });

    if (packageInfo && fieldCount >= packageInfo.max_fields) {
      return res.status(403).json({
        EC: 0,
        EM: `Package ${owner.service_package.package_name} chỉ cho phép tối đa ${packageInfo.max_fields} yard. You has been có ${fieldCount} yard. Please nâng cấp lên Package premium.`,
      });
    }

    // Lưu information vào req để sử dụng trong controller
    req.ownerPackage = {
      package_name: owner.service_package.package_name,
      expires_at: owner.service_package.expires_at,
      field_count: fieldCount,
      max_fields: packageInfo?.max_fields || 999,
    };

    next();
  } catch (error) {
    console.error("Error checking service package:", error);
    res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};

module.exports = { checkServicePackage };

