const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authentication");
const { getMyReviews } = require("../controller/reviewsController");

router.get("/my", protect, getMyReviews);

module.exports = router;
