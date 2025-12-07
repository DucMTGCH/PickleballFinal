const Owner = require("../models/Owner");
const User = require("../models/User");
const Pagination = require("../utils/Pagination");
const Field = require("../models/Field");
const { processImage, getProfilePicture } = require("../utils/ProcessIMG");
const bcrypt = require("bcrypt");
const { hashPassword } = require("../utils/Password");
const { sendOwnerApprovalEmail } = require("../utils/emailService");
// Owner Controllers
const getAllOwner = async (req, res) => {
  try {
    const page =
      req.query.page && req.query.page > 0 ? parseInt(req.query.page) : 1;
    const limit =
      req.query.limit && req.query.limit > 0 ? parseInt(req.query.limit) : 9;

    const pagination = new Pagination(Owner.find(), page, limit);

    const paginatedFields = await pagination.paginate();

    res.status(200).json(paginatedFields);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getOwner = async (req, res) => {
  try {
    const { id } = req.params;

    const owner = await Owner.findById(id);
    if (!owner) {
      return res.status(404).json({ message: "Owner not found" });
    }

   
    let profilePicture = null;
    if (owner.profile_picture) {
      profilePicture = `data:image/png;base64,${owner.profile_picture}`;
    }

   
    res.status(200).json({
      owner,
      profilePicture,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const addOwner = async (req, res) => {
  try {
    const {
      business_name,
      address,
      phone_number,
      email,
      citizen_identification_card,
      account_status = "inactive",
      password,
      payment_keys, 
    } = req.body;

    const profile_picture = req.file
      ? await processImage(req.file.buffer)
      : null;

    const hashedPassword = await hashPassword(password);

    const newOwner = new Owner({
      business_name,
      address,
      phone_number,
      email,
      password: hashedPassword, 
      citizen_identification_card,
      account_status,
      profile_picture,
      payment_keys: payment_keys
        ? {
            client_id: payment_keys.client_id || null,
            api_key: payment_keys.api_key || null,
            checksum_key: payment_keys.checksum_key || null,
          }
        : {}, 
    });

    await newOwner.save();

    res.status(200).json({
      EC: 1,
      EM: "Add owner yard Success",
      newOwner,
    });
  } catch (error) {
    res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};


const updateOwner = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      business_name,
      address,
      phone_number,
      password,
      citizen_identification_card,
      account_status,
      payment_keys, // Add information Payment 
    } = req.body;

    const owner = await Owner.findById(id);
    if (!owner) {
      return res.status(404).json({ EC: 0, EM: "Not found owner yard" });
    }

    const profile_picture = await getProfilePicture(req, owner.profile_picture);

    
    const hashedPassword = password
      ? await hashPassword(password)
      : owner.password;

    const willBeApproved =
      account_status === "active" && owner.account_status !== "active";

    const updatedPaymentKeys = payment_keys
      ? {
          client_id: payment_keys.client_id || owner.payment_keys?.client_id,
          api_key: payment_keys.api_key || owner.payment_keys?.api_key,
          checksum_key: payment_keys.checksum_key || owner.payment_keys?.checksum_key,
        }
      : owner.payment_keys;

    const updateData = {
      business_name,
      address,
      phone_number,
      password: hashedPassword,
      profile_picture, 
      citizen_identification_card,
      account_status,
      payment_keys: updatedPaymentKeys, 
    };

    const updatedOwner = await Owner.findByIdAndUpdate(id, updateData, {
      new: true,
    });

    res.status(200).json({
      EC: 1,
      EM: "Update Information owner Success",
      data: updatedOwner,
    });

    if (willBeApproved && updatedOwner?.email) {
      sendOwnerApprovalEmail({
        ownerEmail: updatedOwner.email,
        businessName: updatedOwner.business_name,
      }).catch((error) =>
        console.error("Unable to send email to approve owner:", error.message)
      );
    }
  } catch (error) {
    res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};

const deleteOwner = async (req, res) => {
  try {
      const { id } = req.params;

      // Delete owner
      const owner = await Owner.findByIdAndDelete(id);
      if (!owner) {
          return res.status(404).json({ 
              "EC": 0,
              "EM": "Not found owner",
          });
      }

      await Field.deleteMany({ owner_id: id });

      res.status(200).json({ 
          "EC": 1,
          "EM": "The owner and their yard have been deleted.",
      });
  } catch (error) {
      res.status(500).json({ 
          "EC": 0,
          "EM": error.message,
      });
  }
};


// User Controllers
const getAllUser = async (req, res) => {
  try {
    const page =
      req.query.page && req.query.page > 0 ? parseInt(req.query.page) : 1;
    const limit =
      req.query.limit && req.query.limit > 0 ? parseInt(req.query.limit) : 9;

    const pagination = new Pagination(User.find(), page, limit);

    const paginatedFields = await pagination.paginate();

    res.status(200).json(paginatedFields);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getUser = async (req, res) => {
  try {
    const { id } = req.params;

        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }    
        let profilePicture = null;
        if (user.profile_picture) {
            profilePicture = `data:image/png;base64,${user.profile_picture}`;
        }   
        res.status(200).json({
            "EC": 1,
            "EM": "User found",
            user,
            profilePicture
        });
    } catch (error) {
        res.status(500).json({ 
            "EC": 0,
            "EM":  error.message,
            });
    }
};

const addUser = async (req, res) => {
    try {
        const { name, email, password, phone_number, account_status, user_role , verificationToken, isVerified } = req.body;
        const profilePicture = req.file ? await processImage(req.file.buffer) : null;

        const hashedPassword = await hashPassword(password);

        const newUser = new User({
            name,
            email,
            password: hashedPassword, 
            phone_number,
            account_status,
            user_role,
            profile_picture: profilePicture,
            verificationToken,
            isVerified
        });

    await newUser.save();
    res.status(200).json({
      EC: 1,
      EM: "Add user Success",
      newUser,
    });
  } catch (error) {
    res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};

const updateUser = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, password, phone_number, account_status, user_role, verificationToken, isVerified } = req.body;

        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const profilePicture = await getProfilePicture(req, user.profile_picture);

        let hashedPassword = password ? await hashPassword(password) : user.password;

        let updateData = {
            name,
            email,
            phone_number,
            password: hashedPassword, // Lưu Password has been mã hóa or giữ Password cũ
            profile_picture: profilePicture, // Giữ hình ảnh cũ nếu no thay đổi
            account_status,
            user_role,
            verificationToken,
            isVerified
        };

        const updatedUser = await User.findByIdAndUpdate(
            id,
            updateData,
            { new: true }
        );


        res.status(200).json({
            "EC": 1,
            "EM": "Update user information Success",
            updatedUser
        });
    } catch (error) {
        res.status(500).json({
            "EC": 0,
            "EM": error.message,
        });
    }

};
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findByIdAndDelete(id);
    if (!user) {
      return res.status(404).json({
        EC: 0,
        EM: "User not found",
      });
    }
    res.status(200).json({
      EC: 1,
      EM: "Delete user Success",
    });
  } catch (error) {
    res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};

module.exports = {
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
};
