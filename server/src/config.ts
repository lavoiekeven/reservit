
export default {
    jwt: {
        secret: 'camping_domaine_lavoie',
        expires_in: 28800000,
    },
    superUser: {
        username: process.env.SU_USERNAME || 'cdl',
        password: process.env.SU_PASSWORD || 'C@mping2315'
    },
    devices: {
        password: process.env.SU_PASSWORD || 'C@mping2315'
    },
    db: {
        url: process.env.DB_URL || 'postgresql://postgres:imagemsoft@localhost:5432/postgres'
    }
};