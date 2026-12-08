const router = require("express").Router();
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const Shift = require("../models/Shift");

router.post("/", auth, role(["admin"]), async (req,res)=>{
  res.json(await Shift.create(req.body));
});

router.get("/", auth, async (req,res)=>{
  res.json(await Shift.find());
});

module.exports = router;