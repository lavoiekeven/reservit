"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const http_status_codes_1 = require("http-status-codes");
const JwtTool_1 = require("../../tools/JwtTool");
const router = (0, express_1.Router)();
const db_1 = __importDefault(require("../../db"));
const Logger_1 = __importDefault(require("../../tools/Logger"));
router.get('/:id(*)', JwtTool_1.authenticateJWT, async (req, res) => {
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            let resourceType = await db_1.default.resourceTypes.findOne({ id: req.params.id }, client);
            if (resourceType)
                res.status(http_status_codes_1.StatusCodes.OK).json(resourceType);
            else
                res.status(http_status_codes_1.StatusCodes.NOT_FOUND).send({ error: 'Not found' });
        }
        else {
            let resourceTypes = await db_1.default.resourceTypes.find(req.query, null, client);
            res.status(http_status_codes_1.StatusCodes.OK).json(resourceTypes);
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
    let resourceType = req.body;
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (resourceType.id) {
            let sqlRes = await db_1.default.resourceTypes.update(resourceType, { id: resourceType.id }, client);
            res.json(resourceType);
        }
        else {
            if (resourceType.id !== undefined)
                delete resourceType.id;
            let newResourceType = await db_1.default.resourceTypes.insert(resourceType, client);
            res.json(newResourceType);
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
            let resourceType = await db_1.default.resourceTypes.findOne({ id: req.params.id }, client);
            if (resourceType) {
                let resource = await db_1.default.resources.findOne({ resource_type_id: resourceType.id }, client);
                if (resource) {
                    res.status(http_status_codes_1.StatusCodes.CONFLICT).send('Resource with this type existing');
                }
                else {
                    let sqlRes = await db_1.default.resourceTypes.delete({ id: req.params.id }, client);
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
//# sourceMappingURL=ResourceType.js.map