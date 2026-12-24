"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const http_status_codes_1 = require("http-status-codes");
const db_1 = __importDefault(require("../../db"));
const JwtTool_1 = require("../../tools/JwtTool");
const Logger_1 = __importDefault(require("../../tools/Logger"));
const router = (0, express_1.Router)();
router.get('/:id(*)', JwtTool_1.authenticateJWT, async (req, res) => {
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            let policy = await db_1.default.policies.findOne({ id: req.params.id }, client);
            if (policy)
                res.status(http_status_codes_1.StatusCodes.OK).json(policy);
            else
                res.status(http_status_codes_1.StatusCodes.NOT_FOUND).send({ error: 'Not found' });
        }
        else {
            let policies = await db_1.default.policies.find(req.query, null, client);
            res.status(http_status_codes_1.StatusCodes.OK).json(policies);
        }
        await client.query('COMMIT');
    }
    catch (err) {
        Logger_1.default.error(err);
        if (client)
            await client.query('ROLLBACK');
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
router.post('/', JwtTool_1.authenticateJWT, async (req, res) => {
    let policy = req.body;
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (policy.id) {
            let sqlRes = await db_1.default.policies.update(policy, { id: policy.id }, client);
            res.json(policy);
        }
        else {
            if (policy.id !== undefined)
                delete policy.id;
            let newPolicy = await db_1.default.policies.insert(policy, client);
            res.json(newPolicy);
        }
        await client.query('COMMIT');
    }
    catch (err) {
        Logger_1.default.error(err);
        if (client)
            await client.query('ROLLBACK');
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
router.delete('/:id(*)', JwtTool_1.authenticateJWT, async (req, res) => {
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            let policy = await db_1.default.policies.findOne({ id: req.params.id }, client);
            if (policy) {
                let resource = await db_1.default.pricingModels.findOne({ policy_id: policy.id }, client);
                if (resource) {
                    res.status(http_status_codes_1.StatusCodes.CONFLICT).send('PricingModel with this type existing');
                }
                else {
                    let sqlRes = await db_1.default.policies.delete({ id: req.params.id }, client);
                    res.status(http_status_codes_1.StatusCodes.OK).send('Done');
                }
            }
            else
                res.status(http_status_codes_1.StatusCodes.NOT_FOUND).send('Done');
        }
        await client.query('COMMIT');
    }
    catch (err) {
        Logger_1.default.error(err);
        if (client)
            await client.query('ROLLBACK');
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
exports.default = router;
//# sourceMappingURL=Policy.js.map