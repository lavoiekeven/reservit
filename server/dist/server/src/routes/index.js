"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const express_1 = require("express");
const api_1 = tslib_1.__importDefault(require("./api"));
const router = express_1.Router();
router.use('/api', api_1.default);
exports.default = router;
