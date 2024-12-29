# Multistage build (https://mherman.org/blog/dockerizing-a-react-app/)

####################################################
# build frontend
FROM node:23.5.0 as builder

WORKDIR /reservit

COPY ./client ./

RUN npm install --force
RUN npm run build

COPY ./client/build .

####################################################
# Server
FROM node:23.5.0

# Create app directory
WORKDIR /reservit

COPY ./server ./
RUN rm -rf ./build

RUN npm install --force
RUN npm run build

COPY ./server/build .
RUN cp -R ./src/template ./

EXPOSE 3000

# copy client
COPY --from=builder /reservit/build ./public/

CMD [ "node", "index.js" ]
