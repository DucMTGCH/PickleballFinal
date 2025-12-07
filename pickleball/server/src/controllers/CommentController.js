const Comment = require("../models/Comment");
const Bill = require("../models/Bill");
const { authenticateUser } = require("../utils/checkOwner");
const socketIO = require("../socket");
const User = require("../models/User");
const mongoose = require("mongoose");

// Remove the immediate io initialization
let io;

// Add this function to get io instance
const getSocketIO = () => {
  if (!io) {
    io = socketIO.getIO();
  }
  return io;
};

// Take tất cả comments của một yard
const getFieldComments = async (req, res) => {
  try {
    const { field_id } = req.params;
    const comments = await Comment.find({ field_id })
      .populate({
        path: "user_id",
        select: "name profile_picture bills",
        populate: {
          path: "bills",
          match: {
            field_id,
            status: "complete",
          },
          select: "order_time",
        },
      })
      .sort({ createdAt: -1 });

    const commentsWithOrderTime = comments.map((comment) => {
      const userBills = comment.user_id.bills || [];
      const latestBill = userBills.length > 0 ? userBills[0] : null;

      return {
        _id: comment._id,
        user_id: {
          _id: comment.user_id._id,
          name: comment.user_id.name,
          profile_picture: comment.user_id.profile_picture,
        },
        field_id: comment.field_id,
        rating: comment.rating,
        comment_text: comment.comment_text,
        createdAt: comment.createdAt,
        updatedAt: comment.updatedAt,
        order_time: latestBill ? latestBill.order_time : null,
      };
    });

    res.status(200).json({
      EC: 1,
      EM: "Take comments Success",
      comments: commentsWithOrderTime,
    });
  } catch (error) {
    console.error("Error in getFieldComments:", error);
    res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};

// Add comment mới with Socket.io
const addComment = async (req, res) => {
  try {
    const { field_id, comment_text, rating } = req.body;
    const user_id = req.user.id;

    // Validate rating
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        EC: 0,
        EM: "Rating must be from 1 to 5 stars",
      });
    }

    // Validate comment text
    if (!comment_text || comment_text.trim().length === 0) {
      return res.status(400).json({
        EC: 0,
        EM: "Comment content cannot be blank",
      });
    }

    // Check if user already commented
    // const existingComment = await Comment.findOne({ user_id, field_id });
    // if (existingComment) {
    //     return res.status(400).json({
    //         EC: 0,
    //         EM: "You has been bình luận cho yard này rồi"
    //     });
    // }

    const newComment = new Comment({
      user_id,
      field_id,
      comment_text,
      rating,
    });

    const savedComment = await newComment.save();
    const populatedComment = await Comment.findById(savedComment._id).populate(
      "user_id",
      "name profile_picture"
    );

    // Emit socket event
    const io = getSocketIO();
    if (io) {
      io.to(`field_${field_id}`).emit("receiveComment", populatedComment);
    }

    res.status(201).json({
      EC: 1,
      EM: "Add bình luận Success",
      comment: populatedComment,
    });
  } catch (error) {
    console.error("Error in addComment:", error);
    res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};

//delete comment
const deleteComment = async (req, res) => {
  try {
    const { id } = req.params;
    const auth = authenticateUser(req, res);
    if (!auth) return;
    const user_id = auth.id;

    const comment = await Comment.findById(id);
    if (!comment) {
      return res.status(404).json({
        EC: 0,
        EM: "Comment does not exist",
      });
    }

    if (comment.user_id.toString() !== user_id) {
      return res.status(403).json({
        EC: 0,
        EM: "You do not have permission to delete this comment.",
      });
    }

    await Comment.deleteOne({ _id: id });

    const io = getSocketIO();
    if (io) {
      io.to(`field_${comment.field_id}`).emit("deleteComment", id);
    }

    res.status(200).json({
      EC: 1,
      EM: "Xóa comment Success",
    });
  } catch (error) {
    console.error("Error in deleteComment:", error);
    res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};

// Update comment
const updateComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { comment_text, rating } = req.body;
    const auth = authenticateUser(req, res);
    if (!auth) return;
    const user_id = auth.id;

    const comment = await Comment.findById(id);
    if (!comment) {
      return res.status(404).json({
        EC: 0,
        EM: "Comment does not exist",
      });
    }

    if (comment.user_id.toString() !== user_id) {
      return res.status(403).json({
        EC: 0,
        EM: "You do not have permission to edit this comment.",
      });
    }

    if (!comment_text || comment_text.trim().length === 0) {
      return res.status(400).json({
        EC: 0,
        EM: "Comment content cannot be blank",
      });
    }

    if (rating !== undefined) {
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return res.status(400).json({
          EC: 0,
          EM: "Rating must be an integer from 1 to 5",
        });
      }
      comment.rating = rating;
    }

    comment.comment_text = comment_text;
    await comment.save();

    const populatedComment = await Comment.findById(comment._id).populate(
      "user_id",
      "name profile_picture"
    );

    const io = getSocketIO();
    if (io) {
      io.to(`field_${comment.field_id}`).emit(
        "updateComment",
        populatedComment
      );
    }

    res.status(200).json({
      EC: 1,
      EM: "Update comment Success",
      comment: populatedComment,
    });
  } catch (error) {
    console.error("Error in updateComment:", error);
    res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};

const getAllComments = async (req, res) => {
  try {
    const comments = await Comment.find()
      .populate("user_id", "name profile_picture")
      .populate("field_id", "name location")
      .sort({ createdAt: -1 });

    res.status(200).json({
      EC: 1,
      EM: "Take list comments Success",
      comments,
    });
  } catch (error) {
    res.status(500).json({
      EC: 0,
      EM: error.message,
    });
  }
};

// API Take trung bình số star của một yard
const getFieldRatingAverage = async (req, res) => {
  try {
    const { field_id } = req.params;

    const result = await Comment.aggregate([
      { $match: { field_id: new mongoose.Types.ObjectId(field_id) } },
      {
        $group: {
          _id: "$field_id",
          averageRating: { $avg: "$rating" },
          totalRatings: { $sum: 1 },
        },
      },
    ]);

    const stats = result[0] || { averageRating: 0, totalRatings: 0 };

    res.status(200).json({
      EC: 1,
      EM: "Take information Evaluate Success",
      DT: {
        averageRating: Math.round(stats.averageRating * 10) / 10, // Làm tròn đến 1 chữ số thập phân
        totalRatings: stats.totalRatings,
      },
    });
  } catch (error) {
    console.error("Error in getFieldRatingAverage:", error);
    res.status(500).json({
      EC: 0,
      EM: "Cannot Take information Evaluate",
      DT: error.message,
    });
  }
};

// API Take statistical số lượng Evaluate theo số star
const getFieldRatingStats = async (req, res) => {
  try {
    const { field_id } = req.params;

    const stats = await Comment.aggregate([
      { $match: { field_id: new mongoose.Types.ObjectId(field_id) } },
      {
        $group: {
          _id: "$rating",
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: -1 } }, // Sắp xếp theo số star giảm dần (5->1)
    ]);

    // Tạo object đầy đủ từ 1-5 star
    const ratingStats = {
      5: 0,
      4: 0,
      3: 0,
      2: 0,
      1: 0,
    };

    // Update số liệu thực tế
    stats.forEach((stat) => {
      ratingStats[stat._id] = stat.count;
    });

    const totalComments = Object.values(ratingStats).reduce((a, b) => a + b, 0);

    res.status(200).json({
      EC: 1,
      EM: "Take statistical Evaluate Success",
      DT: {
        ratingStats,
        totalComments,
      },
    });
  } catch (error) {
    console.error("Error in getFieldRatingStats:", error);
    res.status(500).json({
      EC: 0,
      EM: "Cannot Take statistical Evaluate",
      DT: error.message,
    });
  }
};

module.exports = {
  getFieldComments,
  addComment,
  deleteComment,
  updateComment,
  getAllComments,
  getFieldRatingAverage,
  getFieldRatingStats,
};
