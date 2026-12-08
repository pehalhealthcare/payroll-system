const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

exports.register = async (req, res) => {
  try {
    if (!req.body || !req.body.password) {
      return res.status(400).json({ msg: "Invalid data" });
    }

    const hash = await bcrypt.hash(req.body.password, 10);

    const user = await User.create({
      ...req.body,
      password: hash,
    });

    res.json(user);

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: "Error" });
  }
};

exports.login = async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email });

    if (!user) {
      return res.status(400).json({ msg: "Invalid credentials" });
    }

    const valid = await bcrypt.compare(req.body.password, user.password);

    if (!valid) {
      return res.status(400).json({ msg: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET
    );

    res.json({
      token,
      role: user.role,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Login error" });
  }
};


// ================= GET PROFILE =================
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return res.status(404).json({ msg: "User not found" });
    }

    res.json(user);

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Error fetching profile" });
  }
};


// ================= UPDATE PROFILE =================
exports.updateProfile = async (req, res) => {
  try {
    const { name, password } = req.body;

    const updateData = {};

    // ✅ name update
    if (name) {
      updateData.name = name;
    }

    // ✅ password update (optional)
    if (password && password.trim() !== "") {
      const hash = await bcrypt.hash(password, 10);
      updateData.password = hash;
    }

     const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      updateData,
      {
        returnDocument: "after", // ✅ FIXED
        runValidators: true
      }
    ).select("-password");

    res.json(updatedUser);

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Update failed" });
  }
};