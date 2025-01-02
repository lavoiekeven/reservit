# Multistage build (https://mherman.org/blog/dockerizing-a-react-app/)

####################################################
# build frontend
FROM node:23.5.0 as builder

WORKDIR /reservit

COPY ./client ./
RUN rm -rf ./build

RUN npm install --force

RUN npm run build

####################################################
# Server
FROM node:23.5.0

# Create app directory
WORKDIR /reservit-build

COPY ./server ./
RUN rm -rf ./build

RUN npm install --force
RUN npm run build

WORKDIR /reservit

RUN cp -R /reservit-build/build/* ./
RUN cp -R /reservit-build/node_modules ./
RUN cp -R /reservit-build/src/template ./
RUN rm -rf /reservit-build

EXPOSE 3000

# copy client
COPY --from=builder /reservit/build ./public/

CMD [ "node", "index.js" ]
