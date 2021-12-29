"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const express_1 = require("express");
const http_status_codes_1 = require("http-status-codes");
const jwtTool_1 = require("./jwtTool");
const router = express_1.Router();
const db_1 = tslib_1.__importDefault(require("../../service/db"));
const PasswordTool_1 = require("../../shared/PasswordTool");
router.get('/:id(*)', jwtTool_1.authenticateJWT, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    try {
        const id = req.params.id;
        if (id) {
            db_1.default.users.findOne({ _id: id }, (err, user) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                return res.json(user);
            });
        }
        else {
            db_1.default.users.find(req.query, {}, (err, users) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                res.json(users);
            });
        }
    }
    catch (err) {
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
}));
router.post('/changepassword', jwtTool_1.authenticateJWT, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    const { id, oldPassword, newPassword } = req.body;
    try {
        if (id) {
            if (oldPassword) {
                db_1.default.users.findOne({ _id: id }, (err, user) => {
                    if (err)
                        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                    if (user) {
                        if (PasswordTool_1.comparePassword(oldPassword, user.password)) {
                            if (newPassword) {
                            }
                            else
                                return res.status(http_status_codes_1.StatusCodes.BAD_REQUEST).json({ error: 'Missing newPassword in body.' });
                        }
                        else
                            return res.status(http_status_codes_1.StatusCodes.FORBIDDEN).json({ error: 'oldPassword not corresponding.' });
                    }
                    else
                        return res.status(http_status_codes_1.StatusCodes.NOT_FOUND).json({ error: 'User not found.' });
                });
            }
            else
                return res.status(http_status_codes_1.StatusCodes.BAD_REQUEST).json({ error: 'Missing oldPassword in body.' });
        }
        else
            return res.status(http_status_codes_1.StatusCodes.BAD_REQUEST).json({ error: 'Missing id in body.' });
    }
    catch (err) {
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
}));
router.post('/', jwtTool_1.authenticateJWT, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    let { user } = req.body;
    try {
        if (user._id) {
            if (user.newPassword) {
                let cryptedPassword = PasswordTool_1.cryptPassword(user.newPassword);
                user.password = cryptedPassword;
                delete user.newPassword;
            }
            db_1.default.users.update({ _id: user._id }, user, {}, (err, numReplaced) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                res.json(user);
            });
        }
        else {
            if (user._id !== undefined)
                delete user._id;
            db_1.default.users.insert(user, (err, doc) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                res.json(doc);
            });
        }
    }
    catch (err) {
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
}));
router.delete('/:id(*)', jwtTool_1.authenticateJWT, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    try {
        if (id) {
            db_1.default.users.remove({ _id: id }, {}, function (err, numRemoved) {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                res.status(http_status_codes_1.StatusCodes.OK).send('Done');
            });
        }
    }
    catch (err) {
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
}));
exports.default = router;
