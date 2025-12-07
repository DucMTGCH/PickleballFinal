const express = require("express");
const router = express.Router();
const { getFieldComments, addComment, deleteComment, getAllComments, updateComment, getFieldRatingAverage, getFieldRatingStats, } = require("../controllers/CommentController");
const middlewareController = require("../controllers/middlewareControler");

// Take tất cả comments của một yard
router.get("/:field_id", getFieldComments);

// Take tất cả comments
router.get('/', getAllComments);

// Add comment mới (yêu cầu Login)
router.post("/", middlewareController.verifyToken, addComment);
// Update comment (yêu cầu Login)
router.put("/:id", middlewareController.verifyToken, updateComment);
//delete comment (yêu cầu Login)
router.delete("/:id", middlewareController.verifyToken, deleteComment);

router.get('/stats/:field_id', getFieldRatingStats);

router.get('/average/:field_id', getFieldRatingAverage);


module.exports = router;