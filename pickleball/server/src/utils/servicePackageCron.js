const cron = require("node-cron");
const Owner = require("../models/Owner");
const ServiceSubscription = require("../models/ServiceSubscription");

/**
 * Cron job Checkvà Update status service package expired
 * Chạy mỗi ngày lúc 00:00
 */
const checkExpiredPackages = async () => {
  try {
    const now = new Date();

    // Tìm các Owner có service package expired
    const expiredOwners = await Owner.find({
      "service_package.expires_at": { $lt: now },
      "service_package.package_name": { $ne: null },
    });

    if (expiredOwners.length > 0) {
      console.log(`📅 Found ${expiredOwners.length} service package has been expired`);

      for (const owner of expiredOwners) {
        // Update subscription status
        if (owner.service_package.subscription_id) {
          await ServiceSubscription.findByIdAndUpdate(
            owner.service_package.subscription_id,
            { status: "expired" }
          );
        }

        //delete information service package khỏi Owner (or giữ lại để hiển thị thông báo)
        // Ở đây ta giữ lại để hiển thị thông báo expired
        console.log(
          `⚠️  service package của owner yard ${owner.business_name} (${owner.email}) has been expired`
        );
      }
    } else {
      console.log("✅ no have service package expired");
    }
  } catch (error) {
    console.error("❌ Error whenCheck service package expired:", error);
  }
};

/**
 * Khởi động cron job Checkservice package
 */
const startServicePackageCron = () => {
  // Chạy mỗi ngày lúc 00:00
  cron.schedule("0 0 * * *", checkExpiredPackages);

  // Chạy ngay whenkhởi động để Checkcác Package has been expired
  checkExpiredPackages();

  console.log("✅ has been khởi động cron job Checkservice package expired (chạy mỗi ngày lúc 00:00)");
};

module.exports = { startServicePackageCron, checkExpiredPackages };

