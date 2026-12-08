const Audit = require("../models/AuditLog");

module.exports = async (req,res,next)=>{
  await Audit.create({
    userId: req.user?.id,
    action: req.method + " " + req.originalUrl
  });
  next();
};