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
const PasswordTool_1 = require("../../tools/PasswordTool");
const Logger_1 = __importDefault(require("../../tools/Logger"));
router.get('/:id(*)', JwtTool_1.authenticateJWT, async (req, res) => {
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
router.post('/:id(*)/changepassword/', JwtTool_1.authenticateJWT, async (req, res) => {
    const { oldPassword, newPassword } = req.body;
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            if (oldPassword) {
                let user = await db_1.default.users.findOne({ id: req.params.id }, client);
                if (user) {
                    if ((0, PasswordTool_1.comparePassword)(oldPassword, user.password)) {
                        if (newPassword) {
                            await db_1.default.users.update({ password: (0, PasswordTool_1.cryptPassword)(newPassword) }, { id: req.params.id }, client);
                            res.status(http_status_codes_1.StatusCodes.OK).json({});
                        }
                        else
                            res.status(http_status_codes_1.StatusCodes.BAD_REQUEST).json({ error: 'Missing newPassword in body.' });
                    }
                    else
                        res.status(http_status_codes_1.StatusCodes.FORBIDDEN).json({ error: 'oldPassword not corresponding.' });
                }
                else
                    res.status(http_status_codes_1.StatusCodes.NOT_FOUND).json({ error: 'User not found.' });
            }
            else
                res.status(http_status_codes_1.StatusCodes.BAD_REQUEST).json({ error: 'Missing oldPassword in body.' });
        }
        else
            res.status(http_status_codes_1.StatusCodes.BAD_REQUEST).json({ error: 'Missing id in body.' });
        await client.query('COMMIT');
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
router.post('/', JwtTool_1.authenticateJWT, async (req, res) => {
    let user = req.body;
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (user.id) {
            let userExists = await db_1.default.users.findOne({ id: user.id }, client);
            if (userExists) {
                //TODO MUIST BE LOGGED USER
                let userWithNewEmail = null;
                if (user.email && userExists.email !== user.email)
                    userWithNewEmail = await db_1.default.users.findOne({ email: userExists.email }, client);
                if (userWithNewEmail)
                    res.status(http_status_codes_1.StatusCodes.FORBIDDEN).json({ error: 'User with this email already exists' });
                else {
                    if (user.newPassword) {
                        let cryptedPassword = (0, PasswordTool_1.cryptPassword)(user.newPassword);
                        user.password = cryptedPassword;
                        delete user.newPassword;
                    }
                    await db_1.default.users.update(user, { id: user.id }, client);
                    res.status(http_status_codes_1.StatusCodes.OK).json(user);
                }
            }
            else
                res.status(http_status_codes_1.StatusCodes.NOT_FOUND).json({ error: 'User not found.' });
        }
        else {
            let userExists = await db_1.default.users.findOne({ email: user.email }, client);
            if (!userExists)
                userExists = await db_1.default.users.findOne({ username: user.username }, client);
            if (userExists) {
                res.status(http_status_codes_1.StatusCodes.FORBIDDEN).json({ error: 'User already exists.' });
            }
            else {
                if (user.id !== undefined)
                    delete user.id;
                if (!user.password)
                    return res.status(http_status_codes_1.StatusCodes.BAD_REQUEST).json({ error: 'Password is required.' });
                user.password = (0, PasswordTool_1.cryptPassword)(user.password);
                let newUser = await db_1.default.users.insert(user, client);
                res.json(newUser);
            }
            await client.query('COMMIT');
        }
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
            let userExists = await db_1.default.users.findOne({ id: req.params.id }, client);
            if (userExists) {
                await db_1.default.users.delete({ id: req.params.id }, client);
                res.status(http_status_codes_1.StatusCodes.OK).send('Done');
            }
            else
                res.status(http_status_codes_1.StatusCodes.NOT_FOUND).json({ error: 'user not found' });
        }
        else
            res.status(http_status_codes_1.StatusCodes.BAD_REQUEST).json({ error: 'missing user id' });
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
//# sourceMappingURL=User.js.map