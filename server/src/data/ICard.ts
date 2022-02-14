import { IUser } from './IUser';

export interface ICard {
    _id?: any,
    user: IUser,
    uid: string
}