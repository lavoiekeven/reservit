import bcrypt from 'bcrypt';
const saltRounds = 10;

export const cryptPassword = (password: string) => {
    return bcrypt.hashSync(password, bcrypt.genSaltSync(saltRounds));
};

export const comparePassword = (password: string, hashword: string | undefined) => {
    return bcrypt.compareSync(password, hashword ? hashword : '');
};