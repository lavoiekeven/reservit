import { client, initTestHelper, token } from './test_helper.spec';
//Require the dev-dependencies
import chai from 'chai';
import chaiHttp from 'chai-http';
import { StatusCodes } from 'http-status-codes';

import app from '../src/server';
import db from '../src/db';
import { User } from '../src/types/User';
import { cryptPassword } from '../src/tools/PasswordTool';

const expect = chai.expect;
chai.use(chaiHttp);

let user: User | null = null;


describe('API User', () => {

  before(async () => {
    try {
      await initTestHelper();
    }
    catch (err) {
      console.log(err.message);
    }
  });

  beforeEach(async () => {
    try {
      if (client) {
        await db.users.delete({ username: { $ne: 'admin' } }, client);

        let newUser: User = {
          email: 'banane@pomme.com',
          first_name: 'Banane',
          last_name: 'Pomme',
          password: cryptPassword('password'),
          username: 'banane'
        }

        user = await db.users.insert(newUser, client);
      }
    }
    catch (err) {
      console.log('TEST Object - ' + err.stack);
    }
  });

  ///////////////////////////////////////////////////////////////////////////////
  /// GET
  it('GET - it should get a user by id', (done) => {
    chai.request(app)
      .get('/api/user/' + user?.id)
      .set({ "Authorization": `Bearer ${token}` })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.OK);
        expect(res).to.be.json;
        expect(res.body).include({ id: user?.id, first_name: 'Banane' });
        done();
      });
  });

  it('GET - it should get all users', (done) => {
    chai.request(app)
      .get('/api/user')
      .set({ "Authorization": `Bearer ${token}` })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.OK);
        expect(res.body).to.be.an('array');
        expect(res.body).to.have.lengthOf(2);
        done();
      });
  });

  ///////////////////////////////////////////////////////////////////////////////
  /// POST
  it('POST - it should allow user to change password', (done) => {
    chai.request(app)
      .post('/api/user/' + user?.id + '/changepassword')
      .set({ "Authorization": `Bearer ${token}` })
      .set('content-type', 'application/x-www-form-urlencoded')
      .send({ oldPassword: 'password', newPassword: 'newpassword' })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.OK);
        done();
      });
  });

  it('POST - it should fail for a user to change password with bad oldPassword', (done) => {
    chai.request(app)
      .post('/api/user/' + user?.id + '/changepassword')
      .set({ "Authorization": `Bearer ${token}` })
      .set('content-type', 'application/x-www-form-urlencoded')
      .send({ oldPassword: 'password1', newPassword: 'newpassword' })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.FORBIDDEN);
        done();
      });
  });

  it('POST - it should create a user', (done) => {
    chai.request(app)
      .post('/api/user')
      .set({ "Authorization": `Bearer ${token}` })
      .set('content-type', 'application/x-www-form-urlencoded')
      .send({
        email: 'newbanane@pomme.com',
        first_name: 'Banane',
        last_name: 'Pomme',
        password: 'password',
        username: 'newbanane'
      })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.OK);
        expect(res).to.be.json;
        expect(res.body).be.a('object');
        expect(res.body).include({ first_name: 'Banane', username: 'newbanane' });
        done();
      });
  });

  it('POST - it should fail to create a user with an existing email', (done) => {
    chai.request(app)
      .post('/api/user')
      .set({ "Authorization": `Bearer ${token}` })
      .set('content-type', 'application/x-www-form-urlencoded')
      .send({
        email: 'banane@pomme.com',
        first_name: 'Banane',
        last_name: 'Pomme',
        password: 'password',
        username: 'banane'
      })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.FORBIDDEN);
        done();
      });
  });

  it('POST - it should update a user', (done) => {
    chai.request(app)
      .post('/api/user')
      .set({ "Authorization": `Bearer ${token}` })
      .set('content-type', 'application/x-www-form-urlencoded')
      .send({ ...user, first_name: 'Roger' })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.OK);
        expect(res).to.be.json;
        expect(res.body).be.a('object');
        expect(res.body).include({ first_name: 'Roger' });
        done();
      });
  });

  ///////////////////////////////////////////////////////////////////////////////
  /// DELETE
  it('DELETE - it should delete a user by id', (done) => {
    chai.request(app)
      .delete('/api/user/' + user?.id)
      .set({ "Authorization": `Bearer ${token}` })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.OK);
        done();
      });
  });

  it('DELETE - it should fails to delete a user by an inexisting id', (done) => {
    chai.request(app)
      .delete('/api/user/dsad1515161656165')
      .set({ "Authorization": `Bearer ${token}` })
      .end((err, res) => {
        expect(res).have.status(StatusCodes.NOT_FOUND);
        done();
      });
  });
});
