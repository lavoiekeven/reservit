"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const fs_1 = __importDefault(require("fs"));
const http_status_codes_1 = require("http-status-codes");
const config_1 = __importDefault(require("../../config"));
const db_1 = __importDefault(require("../../db"));
const JwtTool_1 = require("../../tools/JwtTool");
const Logger_1 = __importDefault(require("../../tools/Logger"));
const router = (0, express_1.Router)();
fs_1.default.mkdirSync(config_1.default.imageDirectory, { recursive: true });
router.get('/:id(*)', async (req, res) => {
    let client = null;
    try {
        client = await db_1.default.getConnection();
        if (req.params.id) {
            let user = await db_1.default.users.findOne({ id: req.params.id }, client);
            res.status(http_status_codes_1.StatusCodes.OK).json(user);
        }
        else {
            //TODO MUIST BE ADMIN
            let users = await db_1.default.users.find(req.query, null, client);
            res.status(http_status_codes_1.StatusCodes.OK).json(users);
        }
    }
    catch (err) {
        Logger_1.default.error(err);
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
router.post('/', JwtTool_1.authenticateJWT, async (req, res) => {
    const reqFiles = req.files;
    if (!reqFiles || Object.keys(reqFiles).length === 0) {
        return res.status(400).send('No files were uploaded.');
    }
    // The name of the input field (i.e. "sampleFile") is used to retrieve the uploaded file
    let sampleFile = reqFiles.file;
    let filename = req.body.filename ?? sampleFile.md5;
    let uploadFilePath = config_1.default.imageDirectory + '/' + filename;
    if (!fs_1.default.existsSync(uploadFilePath)) {
        sampleFile.mv(uploadFilePath, function (err) {
            if (err)
                return res.status(500).send(err);
            res.send(filename);
        });
    }
    else
        res.send(filename);
});
router.delete('/:id(*)', JwtTool_1.authenticateJWT, async (req, res) => {
    /*let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            let userExists = await db.users.findOne({ id: req.params.id }, client);
            if (userExists) {
                await db.users.delete({ id: req.params.id }, client);
                res.status(StatusCodes.OK).send('Done');
            }
            else
                res.status(StatusCodes.NOT_FOUND).json({ error: 'user not found' });
        }
        else
            res.status(StatusCodes.BAD_REQUEST).json({ error: 'missing user id' });
        await client.query('COMMIT');
    }
    catch (err: any) {
        logger.error(err);

        await client.query('ROLLBACK');
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }*/
});
exports.default = router;
//# sourceMappingURL=Image.js.map