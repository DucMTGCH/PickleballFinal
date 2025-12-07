const express = require("express");
const router = express.Router();
const upload = require("../middlewares/uploadIMG");
const {
  getAllOwner,
  getOwner,
  addOwner,
  updateOwner,
  deleteOwner,
  getAllUser,
  getUser,
  addUser,
  updateUser,
  deleteUser,
} = require("../controllers/AdminControler");
const {
  getAllServicePackages,
  getServicePackage,
  createServicePackage,
  updateServicePackage,
  deleteServicePackage,
  getServicePackageStats,
} = require("../controllers/AdminServicePackageController");
const middlewareController = require("../controllers/middlewareControler");

// Owner Routes
router.get("/owners", middlewareController.verifyTokenAdmin, getAllOwner);
router.get("/owners/:id", middlewareController.verifyToken, getOwner);
router.post(
  "/owners",
  middlewareController.verifyTokenAdmin,
  upload.single("profile_picture"),
  addOwner
);
router.put(
  "/owners/:id",
  middlewareController.verifyToken,
  upload.single("profile_picture"),
  updateOwner
);
router.delete(
  "/owners/:id",
  middlewareController.verifyTokenAdmin,
  deleteOwner
);

// User Routes
router.get("/users", middlewareController.verifyTokenAdmin, getAllUser);
router.get("/users/:id", middlewareController.verifyToken, getUser);
router.post(
  "/users",
  middlewareController.verifyTokenAdmin,
  upload.single("profile_picture"),
  addUser
);
router.put(
  "/users/:id",
  middlewareController.verifyToken,
  upload.single("profile_picture"),
  updateUser
);
router.delete("/users/:id", middlewareController.verifyTokenAdmin, deleteUser);

// Service Package Routes
router.get("/service-packages", middlewareController.verifyTokenAdmin, getAllServicePackages);
router.get("/service-packages/stats", middlewareController.verifyTokenAdmin, getServicePackageStats);
router.get("/service-packages/:id", middlewareController.verifyTokenAdmin, getServicePackage);
router.post("/service-packages", middlewareController.verifyTokenAdmin, createServicePackage);
router.put("/service-packages/:id", middlewareController.verifyTokenAdmin, updateServicePackage);
router.delete("/service-packages/:id", middlewareController.verifyTokenAdmin, deleteServicePackage);

module.exports = router;
