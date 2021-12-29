# Trako
Nodejs application that allow to keep object tracking location.

## Project components
* **Server**: REST Backend API. This projet is coded in Typescript. The framework uses is Express.
* **Client**: User graphical. This projet is coded in Typescript. The framework uses is Express.
* **db**: This project uses MongoDb as the database engine.

## Requirements
* [Node.js](https://nodejs.org/en/download/)
* [Visual studio Code](https://code.visualstudio.com/)
* [MongoDb] or [Docker for windows]

## Preparing the environment
	1. Open a terminal at the root of the project
	2. Install Server dependencies
		a. run `cd server`
		b. run `npm i`

	3. Install client dependencies
		a. run `cd client`
		b. run `npm i`

## How to start Application in development mode
* How to start the Server
    1. Open visual studio code in the directory './server'
    2. Adjust database connection string's configuration (./server/src/config.ts)
    3. Run `npm start`
	4. To debug (with breakpoint), you can attach the debugger to the running process

* How to start the Client
    1. Open visual studio code in the directory './client'
    2. Run `npm start`
	3. To debug (with breakpoint), you can launch a chrome debugger

## Generate static frontend
When deployed static, the frontend is like any static web site ans can be distribute by any web server.
    1. Open a new terminal
    2. run `cd client`
    3. run `npm run build`
    4. To make the trako server host the static web pages, just put the generated file ('./client/build') in the folder './server/src/public'

## Build docker container
To simplify the deployment a single container can be created. This container host the server. The server is also distribute the static frontend 

## Run test with npm
1. open a new terminal
2. run `cd server`
3 `npm test` run tests on the server application
