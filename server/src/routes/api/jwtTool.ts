import { Request, Response, NextFunction } from 'express';
import config from '../../config';
import jwt from 'jsonwebtoken';
import { IUser } from '../../data/IUser';

export const authenticateJWT = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (authHeader) {
        const token = authHeader.split(' ')[1];

        jwt.verify(token, config.jwt.secret, (err, tokenData: any) => {
            if (err)
                return res.sendStatus(403);
            if (tokenData?.user)
                req.token_user = (tokenData.user as IUser);
            next();
        });
    } else
        res.sendStatus(401);
};