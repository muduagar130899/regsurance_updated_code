import { body, validationResult } from 'express-validator';

export const validateRegsuranceUser = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required'),
  
  body('email')
    .trim()
    .isEmail()
    .withMessage('Invalid email address')
    .normalizeEmail(),

  body('status')
    .optional()
    .isIn(['active', 'inactive', '1', '0', 'true', 'false'])
    .withMessage('Status must be either active or inactive'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  }
];
