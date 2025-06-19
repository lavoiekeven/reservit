import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from '../../tools/JwtTool'
const router = Router();
import db from '../../db';
import { cryptPassword, comparePassword } from '../../tools/PasswordTool';
import { User } from '../../types/User';
import { PoolClient } from 'pg';
import logger from '../../tools/Logger';
import { v4 as uuidv4 } from 'uuid';
import { config } from 'dotenv';
import configs from '../../config';
import fs from 'fs';


fs.mkdirSync(configs.imageDirectory, { recursive: true });

router.get('/:id(*)', async (req: Request, res: Response) => {
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        if (req.params.id) {
            let user = await db.users.findOne({ id: req.params.id }, client);
            res.status(StatusCodes.OK).json(user);
        }
        else {
            //TODO MUIST BE ADMIN
            let users = await db.users.find(req.query, null, client);
            res.status(StatusCodes.OK).json(users);
        }
    }
    catch (err: any) {
        logger.error(err);

        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }
});



router.post('/', authenticateJWT, async (req: Request, res: Response) => {
    if (!req.files || Object.keys(req.files).length === 0) {
        return res.status(400).send('No files were uploaded.');
    }

    // The name of the input field (i.e. "sampleFile") is used to retrieve the uploaded file
    let sampleFile = req.files.file;

    let filename = req.body.filename ?? sampleFile.md5;
    let uploadFilePath = configs.imageDirectory + '/' + filename;

    if (!fs.existsSync(uploadFilePath)) {

        sampleFile.mv(uploadFilePath, function (err) {
            if (err)
                return res.status(500).send(err);

            res.send(filename);
        });
    }
    else
        res.send(filename);
});

router.delete('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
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

export default router;
