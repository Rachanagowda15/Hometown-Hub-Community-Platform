const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

const registerUser = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      hometown,
      hometownType,
      bio,
      interests,
    } = req.body;

    if (!name || !email || !password || !hometown || !hometownType) {
      return res.status(400).json({
        success: false,
        message:
          "Name, email, password, hometown and hometown type are required",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long",
      });
    }

    const existingUser = await User.findOne({
      email: email.toLowerCase(),
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      hometown,
      hometownType,
      bio: bio || "",
      interests: Array.isArray(interests) ? interests : [],
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: "Registration successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        hometown: user.hometown,
        hometownType: user.hometownType,
        bio: user.bio,
        interests: user.interests,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Registration error:", error);

    res.status(500).json({
      success: false,
      message: "Server error during registration",
    });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase(),
    }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "This account has been deactivated",
      });
    }

    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    user.lastActiveAt = new Date();
    await user.save();

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        hometown: user.hometown,
        hometownType: user.hometownType,
        bio: user.bio,
        interests: user.interests,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      success: false,
      message: "Server error during login",
    });
  }
};

const getCurrentUser = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        hometown: req.user.hometown,
        hometownType: req.user.hometownType,
        bio: req.user.bio,
        interests: req.user.interests,
        role: req.user.role,
        profileImage: req.user.profileImage,
      },
    });
  } catch (error) {
    console.error("Get current user error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

const updateProfile = async (req, res) => {
  try {
    const {
      name,
      hometown,
      hometownType,
      bio,
      interests,
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name is required",
      });
    }

    if (
      hometownType &&
      !["city", "village"].includes(hometownType)
    ) {
      return res.status(400).json({
        success: false,
        message: "Hometown type must be city or village",
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    user.name = name.trim();

    if (hometown !== undefined) {
      user.hometown = hometown.trim();
    }

    if (hometownType !== undefined) {
      user.hometownType = hometownType;
    }

    if (bio !== undefined) {
      user.bio = bio.trim();
    }

    if (interests !== undefined) {
      user.interests = Array.isArray(interests)
        ? interests
            .map((item) => item.trim())
            .filter(Boolean)
        : [];
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        profileImage: user.profileImage,
        hometown: user.hometown,
        hometownType: user.hometownType,
        bio: user.bio,
        interests: user.interests,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Update profile error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update profile",
    });
  }
};

module.exports = {
  register: registerUser,
  login: loginUser,
  getCurrentUser,
  updateProfile,
};