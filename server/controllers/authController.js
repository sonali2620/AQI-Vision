const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/config');
const { CITY_DATABASE } = require('../utils/locationResolver');

function generateToken(user) {
  return jwt.sign(
    { id: user._id, email: user.email, name: user.name, role: user.role },
    config.JWT_SECRET,
    { expiresIn: config.JWT_EXPIRES_IN }
  );
}

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, preferredCity } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ error: 'An account with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const normCity = (preferredCity || 'Delhi').trim().toLowerCase();
    const cityEntry = CITY_DATABASE[normCity] || CITY_DATABASE['delhi'];

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      preferredLocation: {
        name: cityEntry.name,
        latitude: cityEntry.lat,
        longitude: cityEntry.lng
      }
    });

    const token = generateToken(user);

    res.status(201).json({
      message: 'Registration successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        preferredLocation: user.preferredLocation,
        alertThreshold: user.alertThreshold
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = generateToken(user);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        preferredLocation: user.preferredLocation,
        alertThreshold: user.alertThreshold
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.json({ user });
  } catch (error) {
    next(error);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, preferredCity, alertThreshold } = req.body;
    const updates = {};
    if (name) updates.name = name;
    if (preferredCity) {
      const norm = preferredCity.trim().toLowerCase();
      const cityEntry = CITY_DATABASE[norm] || { name: preferredCity };
      updates['preferredLocation.name'] = cityEntry.name;
      if (cityEntry.lat !== undefined && cityEntry.lng !== undefined) {
        updates['preferredLocation.latitude'] = cityEntry.lat;
        updates['preferredLocation.longitude'] = cityEntry.lng;
      }
    }
    if (alertThreshold !== undefined) updates.alertThreshold = alertThreshold;

    const user = await User.findByIdAndUpdate(req.user.id, { $set: updates }, { new: true }).select('-passwordHash');
    res.json({ message: 'Profile updated successfully', user });
  } catch (error) {
    next(error);
  }
};
