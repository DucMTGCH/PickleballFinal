const ServicePackage = require("../models/ServicePackage");
const ServiceSubscription = require("../models/ServiceSubscription");
const Owner = require("../models/Owner");


const getAllServicePackages = async (req, res) => {
  try {
    const packages = await ServicePackage.find().sort({ createdAt: -1 });
    
    return res.status(200).json({
      EC: 1,
      EM: "Take list service package Success",
      DT: packages,
    });
  } catch (error) {
    console.error("Error getting service packages:", error);
    return res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};


const getServicePackage = async (req, res) => {
  try {
    const { id } = req.params;
    const packageInfo = await ServicePackage.findById(id);
    
    if (!packageInfo) {
      return res.status(404).json({
        EC: 0,
        EM: "Not found service package",
      });
    }
    
    return res.status(200).json({
      EC: 1,
      EM: "Take information service package Success",
      DT: packageInfo,
    });
  } catch (error) {
    console.error("Error getting service package:", error);
    return res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};


const createServicePackage = async (req, res) => {
  try {
    const { name, price, max_fields, description, features } = req.body;

    if (!name || !price || !max_fields) {
      return res.status(400).json({
        EC: 0,
        EM: "Please fill in complete information (name, price, Maximum number of yards)",
      });
    }

    if (!['basic', 'premium'].includes(name)) {
      return res.status(400).json({
        EC: 0,
        EM: "The package name can only be 'basic' or 'premium''",
      });
    }

    const existingPackage = await ServicePackage.findOne({ name });
    if (existingPackage) {
      return res.status(400).json({
        EC: 0,
        EM: `service package '${name}' has been exist`,
      });
    }

    const newPackage = new ServicePackage({
      name,
      price: Number(price),
      max_fields: Number(max_fields),
      description: description || "",
      features: Array.isArray(features) ? features : [],
    });

    await newPackage.save();

    return res.status(201).json({
      EC: 1,
      EM: "Create service package Success",
      DT: newPackage,
    });
  } catch (error) {
    console.error("Error creating service package:", error);
    return res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};


const updateServicePackage = async (req, res) => {
  try {
    const { id } = req.params;
    const { price, max_fields, description, features } = req.body;

    const packageInfo = await ServicePackage.findById(id);
    if (!packageInfo) {
      return res.status(404).json({
        EC: 0,
        EM: "Not found service package",
      });
    }

    if (price !== undefined) packageInfo.price = Number(price);
    if (max_fields !== undefined) packageInfo.max_fields = Number(max_fields);
    if (description !== undefined) packageInfo.description = description;
    if (features !== undefined) packageInfo.features = Array.isArray(features) ? features : [];

    await packageInfo.save();

    return res.status(200).json({
      EC: 1,
      EM: "Update service package Success",
      DT: packageInfo,
    });
  } catch (error) {
    console.error("Error updating service package:", error);
    return res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};


const deleteServicePackage = async (req, res) => {
  try {
    const { id } = req.params;

    const packageInfo = await ServicePackage.findById(id);
    if (!packageInfo) {
      return res.status(404).json({
        EC: 0,
        EM: "Not found service package",
      });
    }

    const activeSubscriptions = await ServiceSubscription.countDocuments({
      package_name: packageInfo.name,
      status: 'active',
    });

    if (activeSubscriptions > 0) {
      return res.status(400).json({
        EC: 0,
        EM: `Cannotdelete service package. Có ${activeSubscriptions} registed in use Package này.`,
      });
    }

    await ServicePackage.findByIdAndDelete(id);

    return res.status(200).json({
      EC: 1,
      EM: "Delete service package Success",
    });
  } catch (error) {
    console.error("Error deleting service package:", error);
    return res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};

const getServicePackageStats = async (req, res) => {
  try {
    const packages = await ServicePackage.find();
    const packageNames = packages.map((pkg) => pkg.name);

    const ownerCounts = await Owner.aggregate([
      {
        $match: {
          "service_package.package_name": { $in: packageNames },
          "service_package.expires_at": { $gte: new Date() },
        },
      },
      {
        $group: {
          _id: "$service_package.package_name",
          count: { $sum: 1 },
        },
      },
    ]);

    const ownerCountMap = ownerCounts.reduce((acc, curr) => {
      acc[curr._id] = curr.count;
      return acc;
    }, {});

    const stats = await Promise.all(
      packages.map(async (pkg) => {
        const totalSubscriptions = await ServiceSubscription.countDocuments({
          package_name: pkg.name,
        });
        const activeSubscriptions = await ServiceSubscription.countDocuments({
          package_name: pkg.name,
          status: 'active',
        });
        const expiredSubscriptions = await ServiceSubscription.countDocuments({
          package_name: pkg.name,
          status: 'expired',
        });

        return {
          package_id: pkg._id,
          package_name: pkg.name,
          price: pkg.price,
          total_subscriptions: totalSubscriptions,
          active_subscriptions: activeSubscriptions,
          expired_subscriptions: expiredSubscriptions,
          current_owner_count: ownerCountMap[pkg.name] || 0,
        };
      })
    );

    return res.status(200).json({
      EC: 1,
      EM: "Take statistical service package Success",
      DT: stats,
    });
  } catch (error) {
    console.error("Error getting service package stats:", error);
    return res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};

module.exports = {
  getAllServicePackages,
  getServicePackage,
  createServicePackage,
  updateServicePackage,
  deleteServicePackage,
  getServicePackageStats,
};

