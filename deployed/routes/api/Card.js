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
            let card = await db_1.default.cards.findOne({ id: req.params.id }, client);
            if (card)
                res.status(http_status_codes_1.StatusCodes.OK).json(card);
            else
                res.sendStatus(http_status_codes_1.StatusCodes.NOT_FOUND);
        }
        else {
            let cards = await db_1.default.cards.find({}, null, client);
            res.status(http_status_codes_1.StatusCodes.OK).json(cards);
        }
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
    let card = req.body.card;
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (card.id) {
            let sqlRes = await db_1.default.cards.update(card, { id: card.id }, client);
            res.status(http_status_codes_1.StatusCodes.CREATED).json(card);
        }
        else {
            if (card.id !== undefined)
                delete card.id;
            const newCard = await db_1.default.cards.insert(card, client);
            res.status(http_status_codes_1.StatusCodes.OK).json(newCard);
        }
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
router.delete('/:id(*)', JwtTool_1.authenticateJWT, async (req, res) => {
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            let sqlRes = await db_1.default.cards.delete({ id: req.params.id }, client);
            res.status(http_status_codes_1.StatusCodes.OK).send('Done');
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
//# sourceMappingURL=Card.js.map