const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authentication");
const { moodChat } = require("../controller/chatControllers");

router.post("/ask", protect, moodChat);

module.exports = router;
