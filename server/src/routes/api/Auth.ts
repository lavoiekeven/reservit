import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import config from '../../config';
import db from '../../service/db';
import jwt from 'jsonwebtoken';
import { comparePassword } from '../../shared/PasswordTool';
import logger from '../../shared/Logger';

import { IUser } from '../../data/IUser';

// Init shared
const router = Router();

router.post('/', async (req: Request, res: Response) => {
    const { username, password } = req.body;

    const returnSuccess = (expiresIn: number, user: IUser) => {
        res.status(StatusCodes.OK).json({
            token: jwt.sign({ user }, config.jwt.secret, { expiresIn }),
            expiresIn,
            user
        });
    }

    if (username === config.superUser.username && password === config.superUser.password) {
        returnSuccess(config.jwt.defaultExpiresIn,
            {
                _id: '0',
                firstName: 'admin',
                lastName: 'admin',
                username: 'admin',
                email: ''
            });
    }
    else {
        db.users.findOne({}, (err, user) => {
            if (err)
                res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ message: err.message });

            if (user && comparePassword(password, user.password)) {
                delete user.password;
                logger.info('user logged in: ' + JSON.stringify(user));
                returnSuccess(config.jwt.defaultExpiresIn, user);
            }
            else
                return res.status(StatusCodes.UNAUTHORIZED).json({ message: 'Invalid user or password!' });
        });
    }
});

export default router;
