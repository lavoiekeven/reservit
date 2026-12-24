"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const http_status_codes_1 = require("http-status-codes");
const config_1 = __importDefault(require("../../config"));
const db_1 = __importDefault(require("../../db"));
const JwtTool_1 = require("../../tools/JwtTool");
const Logger_1 = __importDefault(require("../../tools/Logger"));
const router = (0, express_1.Router)();
router.get('/:id(*)', JwtTool_1.authenticateJWT, async (req, res) => {
    try {
        var test = config_1.default.fromDb;
        res.status(http_status_codes_1.StatusCodes.OK).json(config_1.default.fromDb);
    }
    catch (err) {
        Logger_1.default.error(err);
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});
router.post('/', JwtTool_1.authenticateJWT, async (req, res) => {
    let configurations = req.body;
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (configurations) {
            db_1.default.sytemConfigurations.delete({}, client);
            db_1.default.sytemConfigurations.insert({ value: configurations }, client);
            await client.query('COMMIT');
            db_1.default.reloadConfigs();
            res.status(http_status_codes_1.StatusCodes.OK).json(config_1.default.fromDb);
        }
        else
            res.status(http_status_codes_1.StatusCodes.BAD_REQUEST);
    }
    catch (err) {
        Logger_1.default.error(err);
        if (client)
            await client.query('ROLLBACK');
        res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
exports.default = router;
//# sourceMappingURL=Configuration.js.map