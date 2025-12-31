# Multistage build (https://mherman.org/blog/dockerizing-a-react-app/)

####################################################
# build frontend
FROM node:23.5.0 as builder

WORKDIR /reservit

COPY ./client ./
RUN rm -rf ./dist

RUN npm install --force

RUN npm run build

####################################################
# Server build
FROM node:23.5.0 AS server-builder

WORKDIR /server

COPY ./server ./
RUN rm -rf ./build

RUN npm install --force
RUN npm run build

####################################################
# Server
FROM node:23.5.0

WORKDIR /reservit

# copy server
COPY --from=server-builder /server/build ./
COPY --from=server-builder /server/src/html_templates ./html_templates
COPY --from=server-builder /server/node_modules ./node_modules

# copy client
COPY --from=builder /reservit/dist ./public/

EXPOSE 3000

CMD [ "node", "index.js" ]
